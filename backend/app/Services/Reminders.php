<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Member;
use App\Models\Reminder;
use Illuminate\Support\Collection;

class Reminders
{
    /**
     * Membres en retard pour la période, avec ce qu'il faut pour les relancer.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public static function candidates(string $period): Collection
    {
        $late = MemberStatus::annotate(Member::where('active', true)->orderBy('last_name')->orderBy('first_name')->get(), $period)
            ->where('status', Member::STATUS_LATE)->values();

        $last = Reminder::where('period', $period)->whereIn('member_id', $late->pluck('id'))
            ->whereIn('status', ['ouvert', 'envoye'])
            ->latest('id')->get()->groupBy('member_id');

        return $late->map(function (Member $m) use ($period, $last) {
            $phone = WhatsApp::normalizePhone($m->phone);
            $message = WhatsApp::render($m, $period, (float) $m->paid_for_period);
            $sent = $last[$m->id] ?? collect();

            return [
                'member' => $m->only(['id', 'first_name', 'last_name', 'full_name', 'phone', 'reminders_enabled', 'last_payment_at', 'paid_for_period']),
                'phone' => $phone,
                'can_send' => $phone !== null && $m->reminders_enabled,
                'reason' => ! $m->reminders_enabled ? 'refuse' : ($phone === null ? 'sans_numero' : null),
                'message' => $message,
                'link' => $phone ? WhatsApp::link($phone, $message) : null,
                'reminded_count' => $sent->count(),
                'last_reminded_at' => $sent->first()?->created_at,
            ];
        });
    }

    /** Envoi par l'API pour une liste de membres. Retourne les rappels créés. */
    public static function sendViaApi(Collection $candidates, string $period, ?int $userId, bool $automatic = false): Collection
    {
        return $candidates->filter(fn ($c) => $c['can_send'])->map(function ($c) use ($period, $userId, $automatic) {
            $member = Member::find($c['member']['id']);
            $result = WhatsApp::sendTemplate($c['phone'], $member, $period, (float) $c['member']['paid_for_period']);

            $reminder = Reminder::create([
                'member_id' => $member->id,
                'period' => $period,
                'mode' => 'api',
                'status' => $result['ok'] ? 'envoye' : 'echec',
                'phone' => $c['phone'],
                'message' => $c['message'],
                'provider_id' => $result['id'],
                'error' => $result['error'],
                'automatic' => $automatic,
                'sent_by' => $userId,
            ]);
            AuditLog::record($automatic ? 'rappel_auto' : 'rappel', $member, [
                'période' => $period, 'mode' => 'api', 'statut' => $reminder->status,
            ]);

            return $reminder;
        })->values();
    }
}
