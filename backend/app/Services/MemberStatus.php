<?php

namespace App\Services;

use App\Models\Contribution;
use App\Models\Member;
use App\Models\Setting;
use Illuminate\Support\Collection;

class MemberStatus
{
    public static function currentPeriod(): string
    {
        return now()->format('Y-m');
    }

    public static function monthlyFee(): float
    {
        return (float) Setting::get('monthly_fee', 0);
    }

    /**
     * Ajoute à chaque membre : status, paid_for_period, total_paid, last_payment_at.
     *
     * @param  Collection<int, Member>  $members
     */
    public static function annotate(Collection $members, ?string $period = null): Collection
    {
        $period ??= self::currentPeriod();
        $ids = $members->pluck('id');
        $fee = self::monthlyFee();

        $paidForPeriod = Contribution::valid()->where('period', $period)->whereIn('member_id', $ids)
            ->groupBy('member_id')->selectRaw('member_id, SUM(amount) as total')->pluck('total', 'member_id');

        $totals = Contribution::valid()->whereIn('member_id', $ids)
            ->groupBy('member_id')
            ->selectRaw('member_id, SUM(amount) as total, MAX(paid_at) as last_paid')
            ->get()->keyBy('member_id');

        return $members->each(function (Member $m) use ($period, $paidForPeriod, $totals, $fee) {
            $paid = (float) ($paidForPeriod[$m->id] ?? 0);
            $m->setAttribute('paid_for_period', round($paid, 2));
            $m->setAttribute('status', $m->statusFor($period, $paid, $fee));
            $m->setAttribute('total_paid', round((float) ($totals[$m->id]->total ?? 0), 2));
            $m->setAttribute('last_payment_at', isset($totals[$m->id]) ? substr((string) $totals[$m->id]->last_paid, 0, 10) : null);
        });
    }
}
