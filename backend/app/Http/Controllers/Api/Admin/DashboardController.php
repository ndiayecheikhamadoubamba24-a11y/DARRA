<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Contribution;
use App\Models\ContactMessage;
use App\Models\Member;
use App\Models\MembershipRequest;
use App\Models\Post;
use App\Services\MemberStatus;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $result = [
            'unread_messages' => ContactMessage::whereNull('read_at')->count(),
            'posts_published' => Post::published()->count(),
        ];

        if ($user->hasRole('admin')) {
            $result['pending_requests'] = MembershipRequest::where('status', MembershipRequest::PENDING)->count();
        }

        if (! $user->hasRole('admin', 'tresorier')) {
            return $result;
        }

        $now = now();
        $period = MemberStatus::currentPeriod();
        $members = MemberStatus::annotate(Member::all(), $period);

        // Évolution sur les 12 derniers mois (date d'encaissement).
        $start = $now->copy()->startOfMonth()->subMonths(11);
        $rows = Contribution::valid()->where('paid_at', '>=', $start->toDateString())
            ->get(['amount', 'paid_at'])
            ->groupBy(fn ($c) => $c->paid_at->format('Y-m'))
            ->map(fn ($g) => round((float) $g->sum('amount'), 2));

        $monthly = [];
        for ($i = 0; $i < 12; $i++) {
            $key = $start->copy()->addMonths($i)->format('Y-m');
            $monthly[] = ['month' => $key, 'total' => $rows[$key] ?? 0];
        }

        return $result + [
            'period' => $period,
            'monthly_fee' => MemberStatus::monthlyFee(),
            'collected_this_month' => $rows[$now->format('Y-m')] ?? 0,
            'collected_this_year' => round((float) Contribution::valid()->whereYear('paid_at', $now->year)->sum('amount'), 2),
            'collected_all_time' => round((float) Contribution::valid()->sum('amount'), 2),
            'members_total' => $members->count(),
            'members_active' => $members->where('active', true)->count(),
            'members_up_to_date' => $members->where('status', Member::STATUS_UP_TO_DATE)->count(),
            'members_late' => $members->where('status', Member::STATUS_LATE)->count(),
            'late_members' => $members->where('status', Member::STATUS_LATE)->take(8)->values()
                ->map->only(['id', 'full_name', 'phone', 'last_payment_at']),
            'monthly' => $monthly,
            'recent' => Contribution::valid()->with('member:id,first_name,last_name')
                ->latest('id')->limit(6)->get()->each->append('method_label'),
        ];
    }
}
