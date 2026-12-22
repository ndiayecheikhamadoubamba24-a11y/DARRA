<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Member;
use App\Models\MembershipRequest;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\MembershipDecision;
use App\Services\WhatsApp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class MembershipRequestController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->query('status', MembershipRequest::PENDING);
        $page = MembershipRequest::with(['reviewer:id,name'])->where('status', $status)->latest('id')->paginate(20);

        // Fiches qui n'ont pas encore de compte en ligne : elles peuvent être reliées à une demande.
        $free = $status === MembershipRequest::PENDING && $page->count()
            ? Member::whereNotIn('id', User::whereNotNull('member_id')->select('member_id'))
                ->orderBy('last_name')->orderBy('first_name')->get(['id', 'first_name', 'last_name', 'phone'])
            : collect();

        $page->through(fn (MembershipRequest $r) => $r->toArray() + [
            'suggested_ids' => $free->filter(fn (Member $m) => $this->looksLike($r, $m))->pluck('id')->values(),
            'whatsapp_link' => $this->whatsappLink($r),
        ]);

        return $page->toArray() + ['members' => $free->values()];
    }

    /** Accepte : relie la demande à une fiche existante, ou en crée une, puis ouvre le compte. */
    public function accept(Request $request, MembershipRequest $membershipRequest)
    {
        $memberId = $request->validate(['member_id' => ['nullable', 'integer', 'exists:members,id']])['member_id'] ?? null;

        $done = DB::transaction(function () use ($request, $membershipRequest, $memberId) {
            $r = $this->lockPending($membershipRequest);
            abort_if(User::where('email', $r->email)->exists(), 422, 'Un compte existe déjà avec cette adresse e-mail.');

            if ($memberId) {
                $member = Member::lockForUpdate()->findOrFail($memberId);
                abort_if(User::where('member_id', $member->id)->exists(), 422, 'Cette fiche membre a déjà un compte.');
                $member->update(array_filter([
                    'phone' => $member->phone ? null : $r->phone,
                    'address' => $member->address ? null : $r->address,
                ]));
            } else {
                $member = Member::create([
                    'first_name' => $r->first_name, 'last_name' => $r->last_name, 'phone' => $r->phone,
                    'address' => $r->address, 'joined_at' => now()->toDateString(),
                ]);
                AuditLog::record('creation', $member, ['nom' => $member->full_name, 'origine' => "demande d'adhésion"]);
            }

            $user = new User(['name' => $r->full_name, 'email' => $r->email, 'password' => $r->password, 'role' => User::ROLE_MEMBER, 'active' => true]);
            $user->member_id = $member->id;
            $user->save();

            $this->close($r, MembershipRequest::ACCEPTED, $request, ['member_id' => $member->id]);
            AuditLog::record('adhesion_acceptee', $r, ['nom' => $r->full_name, 'fiche' => $member->full_name]);

            return $r;
        });

        return $this->answer($done);
    }

    public function refuse(Request $request, MembershipRequest $membershipRequest)
    {
        $note = $request->validate(['decision_note' => ['nullable', 'string', 'max:500']])['decision_note'] ?? null;

        $done = DB::transaction(function () use ($request, $membershipRequest, $note) {
            $r = $this->lockPending($membershipRequest);
            $this->close($r, MembershipRequest::REFUSED, $request, ['decision_note' => $note]);
            AuditLog::record('adhesion_refusee', $r, ['nom' => $r->full_name, 'motif' => $note]);

            return $r;
        });

        return $this->answer($done);
    }

    private function lockPending(MembershipRequest $r): MembershipRequest
    {
        $r = MembershipRequest::lockForUpdate()->findOrFail($r->id);
        abort_if($r->status !== MembershipRequest::PENDING, 422, 'Cette demande a déjà été traitée.');

        return $r;
    }

    private function close(MembershipRequest $r, string $status, Request $request, array $extra): void
    {
        $r->update($extra + ['status' => $status, 'password' => null, 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);
    }

    /** Un problème d'envoi d'e-mail ne doit pas annuler la décision. */
    private function answer(MembershipRequest $r): array
    {
        $sent = rescue(function () use ($r) {
            Notification::route('mail', $r->email)->notify(new MembershipDecision($r));

            return ! in_array(config('mail.default'), ['log', 'array'], true);
        }, false);

        return $r->toArray() + ['mail_sent' => $sent, 'whatsapp_link' => $this->whatsappLink($r)];
    }

    private function whatsappLink(MembershipRequest $r): ?string
    {
        $phone = WhatsApp::normalizePhone($r->phone);
        if (! $phone || $r->status !== MembershipRequest::ACCEPTED) {
            return null;
        }
        $site = Setting::get('site_name', 'Daara Touba Tenerife');

        return WhatsApp::link($phone, "Assalamou alaykoum {$r->first_name},\n\nVotre demande d'adhésion au {$site} est acceptée. Bienvenue !\n\nConnectez-vous avec votre adresse e-mail et le mot de passe que vous avez choisi : ".MembershipDecision::loginUrl());
    }

    private function looksLike(MembershipRequest $r, Member $m): bool
    {
        $phone = WhatsApp::normalizePhone($r->phone);
        $name = fn ($x) => mb_strtolower(trim($x->first_name).' '.trim($x->last_name));

        return ($phone && $phone === WhatsApp::normalizePhone($m->phone)) || $name($r) === $name($m);
    }
}
