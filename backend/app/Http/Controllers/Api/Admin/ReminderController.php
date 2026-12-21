<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Member;
use App\Models\Reminder;
use App\Models\Setting;
use App\Services\MemberStatus;
use App\Services\Reminders;
use App\Services\WhatsApp;
use Illuminate\Http\Request;

class ReminderController extends Controller
{
    /** Membres en retard à relancer pour une période, avec le message prêt. */
    public function preview(Request $request)
    {
        $period = $this->period($request);

        return [
            'period' => $period,
            'api_configured' => WhatsApp::apiConfigured(),
            'auto_enabled' => Setting::get('reminder_auto') === '1',
            'reminder_day' => (int) Setting::get('reminder_day', 10),
            'candidates' => Reminders::candidates($period),
        ];
    }

    /** Le responsable a ouvert WhatsApp avec le message : on garde la trace. */
    public function logLink(Request $request)
    {
        $data = $request->validate([
            'member_id' => ['required', 'integer', 'exists:members,id'],
            'period' => ['required', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
        ]);
        $member = Member::findOrFail($data['member_id']);
        $phone = WhatsApp::normalizePhone($member->phone);
        abort_unless($phone && $member->reminders_enabled, 422, 'Ce membre ne peut pas recevoir de rappel WhatsApp.');

        $paid = (float) (MemberStatus::annotate(collect([$member]), $data['period'])->first()->paid_for_period);
        $reminder = Reminder::create([
            'member_id' => $member->id,
            'period' => $data['period'],
            'mode' => 'lien',
            'status' => 'ouvert',
            'phone' => $phone,
            'message' => WhatsApp::render($member, $data['period'], $paid),
            'sent_by' => $request->user()->id,
        ]);
        AuditLog::record('rappel', $member, ['période' => $data['period'], 'mode' => 'lien']);

        return response()->json($reminder, 201);
    }

    /** Envoi automatique par l'API WhatsApp Cloud. */
    public function send(Request $request)
    {
        abort_unless(WhatsApp::apiConfigured(), 422, "L'envoi automatique n'est pas configuré. Utilisez les liens WhatsApp.");
        $data = $request->validate([
            'period' => ['required', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'member_ids' => ['required', 'array', 'min:1', 'max:200'],
            'member_ids.*' => ['integer'],
        ]);

        $candidates = Reminders::candidates($data['period'])
            ->whereIn('member.id', $data['member_ids'])->values();
        $sent = Reminders::sendViaApi($candidates, $data['period'], $request->user()->id);

        return [
            'sent' => $sent->where('status', 'envoye')->count(),
            'failed' => $sent->where('status', 'echec')->values()->map->only(['member_id', 'error']),
            'skipped' => count($data['member_ids']) - $sent->count(),
        ];
    }

    /** Historique des rappels. */
    public function index(Request $request)
    {
        $q = Reminder::with(['member:id,first_name,last_name', 'sender:id,name'])->latest('id');
        if ($request->filled('period')) {
            $q->where('period', $request->query('period'));
        }
        if ($request->filled('member_id')) {
            $q->where('member_id', $request->query('member_id'));
        }

        return $q->paginate(30);
    }

    private function period(Request $request): string
    {
        $p = (string) $request->query('period', '');

        return preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $p) ? $p : MemberStatus::currentPeriod();
    }
}
