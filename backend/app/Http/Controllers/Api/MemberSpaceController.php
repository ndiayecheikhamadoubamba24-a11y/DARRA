<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Admin\ContributionController;
use App\Http\Controllers\Controller;
use App\Models\Contribution;
use App\Models\Member;
use App\Services\MemberStatus;
use Illuminate\Http\Request;

/**
 * Espace personnel : la fiche vient toujours du compte connecté, jamais d'un numéro envoyé par le navigateur.
 */
class MemberSpaceController extends Controller
{
    public function show(Request $request)
    {
        $member = $this->member($request);
        MemberStatus::annotate(collect([$member]));
        $contributions = $member->contributions()->orderByDesc('paid_at')->orderByDesc('id')->get();
        $valid = $contributions->whereNull('cancelled_at');

        return [
            'period' => MemberStatus::currentPeriod(),
            'monthly_fee' => MemberStatus::monthlyFee(),
            'member' => ['joined_at' => $member->joined_at?->format('Y-m-d')] + $member->only(['full_name', 'phone', 'address', 'active', 'status', 'paid_for_period']),
            'totals' => [
                'all' => round((float) $valid->sum('amount'), 2),
                'count' => $valid->count(),
                'by_year' => $valid->groupBy(fn ($c) => $c->paid_at->format('Y'))
                    ->map(fn ($g) => round((float) $g->sum('amount'), 2))->sortKeysDesc(),
            ],
            'contributions' => $contributions->map(fn (Contribution $c) => [
                'paid_at' => $c->paid_at->format('Y-m-d'),
            ] + $c->only(['id', 'receipt_number', 'amount', 'period', 'method_label', 'cancelled_at']))->values(),
        ];
    }

    public function receipt(Request $request, int $contribution, ContributionController $receipts)
    {
        // Le reçu d'une autre personne répond « introuvable ».
        return $receipts->receipt($this->member($request)->contributions()->findOrFail($contribution));
    }

    private function member(Request $request): Member
    {
        $user = $request->user();
        abort_unless($user->active, 401, 'Session expirée. Veuillez vous reconnecter.');

        return $user->member ?? abort(403, "Votre compte n'est relié à aucune fiche membre.");
    }
}
