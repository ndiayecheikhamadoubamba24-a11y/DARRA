<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\TeamMember;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class TeamController extends Controller
{
    public function index()
    {
        return TeamMember::orderBy('position')->orderBy('id')->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['position'] ??= (int) TeamMember::max('position') + 1;
        $member = TeamMember::create($data);
        $this->storePhoto($request, $member);
        AuditLog::record('creation', $member, ['nom' => $member->name, 'fonction' => $member->role_title]);

        return response()->json($member->fresh(), 201);
    }

    public function update(Request $request, TeamMember $team)
    {
        $data = $this->validated($request, partial: true);
        if ($request->boolean('remove_photo') && $team->photo_path) {
            Storage::disk('public')->delete($team->photo_path);
            $data['photo_path'] = null;
        }
        $team->update($data);
        $this->storePhoto($request, $team);

        return $team->fresh();
    }

    public function destroy(TeamMember $team)
    {
        if ($team->photo_path) {
            Storage::disk('public')->delete($team->photo_path);
        }
        AuditLog::record('suppression', $team, ['nom' => $team->name]);
        $team->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $data = $request->validate(TeamMember::spanishRules([
            'name' => [$req, 'string', 'max:120'],
            'role_title' => [$req, 'string', 'max:120'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'visible' => ['sometimes', 'boolean'],
            'photo' => ['nullable', 'image', 'max:6144'],
        ]));
        unset($data['photo']);

        return $data;
    }

    private function storePhoto(Request $request, TeamMember $member): void
    {
        if ($request->hasFile('photo')) {
            if ($member->photo_path) {
                Storage::disk('public')->delete($member->photo_path);
            }
            $member->update(['photo_path' => $request->file('photo')->store('team', 'public')]);
        }
    }
}
