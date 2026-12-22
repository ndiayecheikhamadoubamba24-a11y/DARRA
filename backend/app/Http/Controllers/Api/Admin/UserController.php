<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    public function index()
    {
        return User::orderBy('name')->get(['id', 'name', 'email', 'role', 'active', 'member_id', 'created_at']);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'role' => ['required', Rule::in(User::ROLES)],
            'password' => ['required', Password::min(8)],
        ]);
        $data['email'] = strtolower($data['email']);
        $user = User::create($data);
        AuditLog::record('creation', $user, ['nom' => $user->name, 'rôle' => $user->role]);

        return response()->json($user->only(['id', 'name', 'email', 'role', 'active']), 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'email' => ['sometimes', 'email', 'max:160', Rule::unique('users')->ignore($user->id)],
            // « Membre » n'a de sens que pour un compte relié à une fiche.
            'role' => ['sometimes', Rule::in($user->member_id ? [...User::ROLES, User::ROLE_MEMBER] : User::ROLES)],
            'active' => ['sometimes', 'boolean'],
            'password' => ['nullable', Password::min(8)],
        ]);
        if (empty($data['password'])) {
            unset($data['password']);
        }

        $me = $request->user();
        if ($user->is($me) && ((isset($data['role']) && $data['role'] !== 'admin') || (isset($data['active']) && ! $data['active']))) {
            abort(422, 'Vous ne pouvez pas retirer vos propres droits d\'administrateur.');
        }

        $before = $user->only(['name', 'email', 'role', 'active']);
        $user->update($data);
        if (isset($data['password']) || (isset($data['active']) && ! $data['active'])) {
            $user->tokens()->delete();
        }
        AuditLog::record('modification', $user, [
            'avant' => $before,
            'après' => $user->only(['name', 'email', 'role', 'active']),
            'mot_de_passe_change' => isset($data['password']),
        ]);

        return $user->only(['id', 'name', 'email', 'role', 'active']);
    }

    /**
     * Suppression définitive d'un compte : il ne peut plus se connecter et son adresse e-mail
     * redevient libre pour créer un nouveau compte. Les paiements qu'il a saisis restent, avec son nom.
     */
    public function destroy(Request $request, User $user)
    {
        abort_if($user->is($request->user()), 422, 'Vous ne pouvez pas supprimer votre propre compte.');
        abort_if(
            $user->role === 'admin' && User::where('role', 'admin')->where('active', true)->whereKeyNot($user->id)->doesntExist(),
            422,
            'Impossible de supprimer le dernier responsable principal.'
        );

        AuditLog::record('suppression', $user, ['nom' => $user->name, 'email' => $user->email, 'rôle' => $user->role]);
        $user->tokens()->delete();
        DB::table('sessions')->where('user_id', $user->id)->delete();
        DB::table('password_reset_tokens')->where('email', $user->email)->delete();
        $user->delete();

        return response()->noContent();
    }
}
