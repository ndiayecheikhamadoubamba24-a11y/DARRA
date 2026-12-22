<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Contribution;
use App\Models\Member;
use App\Models\User;
use App\Services\MemberStatus;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MemberController extends Controller
{
    public function index(Request $request)
    {
        $period = $this->period($request);
        $q = Member::query()->orderBy('last_name')->orderBy('first_name');

        if ($search = trim((string) $request->query('search'))) {
            $like = '%'.mb_strtolower($search).'%';
            $digits = preg_replace('/\D+/', '', $search);
            $q->where(function ($w) use ($like, $digits) {
                $w->whereRaw('LOWER(first_name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(last_name) LIKE ?', [$like])
                    ->orWhereRaw("LOWER(first_name || ' ' || last_name) LIKE ?", [$like])
                    ->orWhereRaw("LOWER(last_name || ' ' || first_name) LIKE ?", [$like]);
                if (strlen($digits) >= 3) {
                    $w->orWhere('phone', 'like', '%'.$digits.'%');
                }
            });
        }

        $members = MemberStatus::annotate($q->get(), $period);

        if ($status = $request->query('status')) {
            $members = $members->where('status', $status)->values();
        }

        return ['period' => $period, 'monthly_fee' => MemberStatus::monthlyFee(), 'data' => $members];
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $member = Member::create($data);
        $this->storePhoto($request, $member);
        AuditLog::record('creation', $member, ['après' => $member->only(array_keys($data))]);

        return response()->json($member, 201);
    }

    /** Fiche membre : informations + tous ses versements du plus récent au plus ancien. */
    public function show(Request $request, Member $member)
    {
        $period = $this->period($request);
        MemberStatus::annotate(collect([$member]), $period);

        $contributions = $member->contributions()
            ->with(['recorder:id,name', 'canceller:id,name'])
            ->orderByDesc('paid_at')->orderByDesc('id')->get()
            ->each->append('method_label');

        $valid = $contributions->whereNull('cancelled_at');

        return [
            'monthly_fee' => MemberStatus::monthlyFee(),
            'member' => $member,
            'contributions' => $contributions,
            'totals' => [
                'all' => round((float) $valid->sum('amount'), 2),
                'count' => $valid->count(),
                'by_year' => $valid->groupBy(fn ($c) => $c->paid_at->format('Y'))
                    ->map(fn ($g) => round((float) $g->sum('amount'), 2))->sortKeysDesc(),
            ],
            'history' => AuditLog::with('user:id,name')
                ->where(fn ($w) => $w->where('subject_type', 'Member')->where('subject_id', $member->id))
                ->orWhere(fn ($w) => $w->where('subject_type', 'Contribution')->whereIn('subject_id', $contributions->pluck('id')))
                ->latest('id')->limit(50)->get(),
        ];
    }

    public function update(Request $request, Member $member)
    {
        $data = $this->validated($request, partial: true);
        $before = $member->only(array_keys($data));
        $member->update($data);
        $this->storePhoto($request, $member);

        $changes = $member->getChanges();
        unset($changes['updated_at']);
        if ($changes) {
            AuditLog::record('modification', $member, [
                'avant' => array_intersect_key($before, $changes),
                'après' => $changes,
            ]);
        }

        return $member;
    }

    /** Un membre n'est jamais supprimé s'il a des versements : on le désactive. */
    public function destroy(Member $member)
    {
        if (Contribution::where('member_id', $member->id)->exists()) {
            abort(422, 'Ce membre a des cotisations enregistrées : il ne peut pas être supprimé. Désactivez-le à la place.');
        }

        AuditLog::record('suppression', $member, ['avant' => $member->toArray()]);
        if ($member->photo_path) {
            Storage::disk('public')->delete($member->photo_path);
        }
        // Le compte en ligne d'un simple membre disparaît avec sa fiche.
        User::where('member_id', $member->id)->where('role', User::ROLE_MEMBER)->get()->each(function (User $u) {
            $u->tokens()->delete();
            $u->delete();
        });
        $member->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        $data = $request->validate([
            'first_name' => [$req, 'string', 'max:80'],
            'last_name' => [$req, 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string', 'max:255'],
            'joined_at' => [$req, 'date'],
            'active' => ['sometimes', 'boolean'],
            'reminders_enabled' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'photo' => ['nullable', 'image', 'max:4096'],
        ]);
        unset($data['photo']);

        return $data;
    }

    private function storePhoto(Request $request, Member $member): void
    {
        if ($request->hasFile('photo')) {
            if ($member->photo_path) {
                Storage::disk('public')->delete($member->photo_path);
            }
            // Les photos des membres restent privées : disque "local", servies via l'API authentifiée.
            $member->update(['photo_path' => $request->file('photo')->store('members', 'local')]);
        }
    }

    public function photo(Member $member)
    {
        abort_unless($member->photo_path && Storage::disk('local')->exists($member->photo_path), 404);

        return Storage::disk('local')->response($member->photo_path);
    }

    private function period(Request $request): string
    {
        $p = (string) $request->query('period', '');

        return preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $p) ? $p : MemberStatus::currentPeriod();
    }
}
