<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Contribution;
use App\Models\Member;
use App\Models\Setting;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ContributionController extends Controller
{
    public function index(Request $request)
    {
        $q = Contribution::with(['member:id,first_name,last_name', 'recorder:id,name'])
            ->orderByDesc('paid_at')->orderByDesc('id');

        if ($request->filled('period')) {
            $q->where('period', $request->query('period'));
        }
        if ($request->filled('month')) { // mois d'encaissement AAAA-MM
            [$y, $m] = explode('-', $request->query('month').'-');
            $q->whereYear('paid_at', (int) $y)->whereMonth('paid_at', (int) $m);
        }
        if ($request->filled('method')) {
            $q->where('method', $request->query('method'));
        }
        if (! $request->boolean('with_cancelled')) {
            $q->valid();
        }

        $page = $q->paginate(30);
        $page->getCollection()->each->append('method_label');

        return $page;
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $member = Member::findOrFail($data['member_id']);
        abort_unless($member->active, 422, 'Ce membre est désactivé. Réactivez-le avant d\'enregistrer un paiement.');

        $contribution = Contribution::create($data + ['recorded_by' => $request->user()->id]);
        AuditLog::record('paiement', $contribution, ['après' => $contribution->only([
            'receipt_number', 'member_id', 'amount', 'paid_at', 'period', 'method', 'note',
        ])]);

        return response()->json($contribution->fresh()->append('method_label'), 201);
    }

    /** Correction d'un paiement : motif obligatoire, ancienne et nouvelle valeur conservées. */
    public function update(Request $request, Contribution $contribution)
    {
        abort_if($contribution->cancelled_at, 422, 'Un paiement annulé ne peut plus être modifié.');

        $data = $this->validated($request, partial: true);
        $reason = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']])['reason'];
        unset($data['member_id']); // on ne change pas le membre d'un paiement : annuler puis ressaisir

        $before = $contribution->only(array_keys($data));
        $contribution->fill($data);
        $dirty = $contribution->getDirty();
        if (! $dirty) {
            return $contribution->append('method_label');
        }
        $contribution->save();

        AuditLog::record('correction', $contribution, [
            'motif' => $reason,
            'avant' => array_intersect_key($before, $dirty),
            'après' => array_intersect_key($contribution->only(array_keys($data)), $dirty),
        ]);

        return $contribution->fresh()->append('method_label');
    }

    /** Annulation (jamais de suppression) : le paiement reste visible, barré, avec le motif. */
    public function cancel(Request $request, Contribution $contribution)
    {
        abort_if($contribution->cancelled_at, 422, 'Ce paiement est déjà annulé.');
        $reason = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']])['reason'];

        $contribution->update([
            'cancelled_at' => now(),
            'cancelled_by' => $request->user()->id,
            'cancel_reason' => $reason,
        ]);
        AuditLog::record('annulation', $contribution, ['motif' => $reason]);

        return $contribution->fresh()->append('method_label');
    }

    public function receipt(Contribution $contribution)
    {
        $contribution->load(['member', 'recorder']);
        $settings = Setting::allValues();
        // Logo envoyé dans les paramètres, sinon celui d'origine.
        $custom = $settings['logo_path'] ?? null;
        $logo = $custom && Storage::disk('public')->exists($custom)
            ? Storage::disk('public')->path($custom)
            : public_path('logo.png');

        $pdf = Pdf::loadView('pdf.receipt', [
            'c' => $contribution,
            'settings' => $settings,
            'logo' => is_file($logo) ? 'data:'.mime_content_type($logo).';base64,'.base64_encode(file_get_contents($logo)) : null,
        ])->setPaper('a5');

        return $pdf->download("recu-{$contribution->receipt_number}.pdf");
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'member_id' => [$req, 'integer', 'exists:members,id'],
            'amount' => [$req, 'numeric', 'gt:0', 'max:1000000'],
            'paid_at' => [$req, 'date', 'before_or_equal:today'],
            'period' => [$req, 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'method' => [$req, Rule::in(Contribution::METHODS)],
            'note' => ['nullable', 'string', 'max:500'],
        ], [
            'period.regex' => 'La période doit être au format AAAA-MM.',
            'paid_at.before_or_equal' => 'La date de paiement ne peut pas être dans le futur.',
        ]);
    }
}
