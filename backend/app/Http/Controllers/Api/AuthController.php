<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\MembershipRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', strtolower($data['email']))->first();

        // Demande d'adhésion encore à l'étude : on ne le dit qu'à la personne qui connaît le mot de passe.
        if (! $user) {
            $pending = MembershipRequest::where('email', strtolower($data['email']))->where('status', MembershipRequest::PENDING)->first();
            if ($pending?->password && Hash::check($data['password'], $pending->password)) {
                throw ValidationException::withMessages([
                    'email' => ["Votre demande d'adhésion est en cours d'examen. Vous pourrez vous connecter dès qu'elle sera acceptée."],
                ]);
            }
        }

        if (! $user || ! Hash::check($data['password'], $user->password) || ! $user->active) {
            throw ValidationException::withMessages([
                'email' => ['Identifiant ou mot de passe incorrect.'],
            ]);
        }

        $token = $user->createToken('admin', ['*'], now()->addDays(7))->plainTextToken;
        auth()->setUser($user);
        AuditLog::record('connexion', $user);

        return response()->json(['token' => $token, 'user' => $this->present($user)]);
    }

    public function me(Request $request)
    {
        return $this->present($request->user());
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->noContent();
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password:sanctum'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $user = $request->user();
        $user->update(['password' => $data['password']]);
        // Déconnecte les autres appareils.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();
        AuditLog::record('changement_mot_de_passe', $user);

        return response()->noContent();
    }

    /**
     * Mot de passe oublié : envoie un lien par e-mail.
     * La réponse est toujours la même, pour ne pas révéler quelles adresses ont un compte.
     */
    public function forgotPassword(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $email = strtolower($data['email']);

        if (User::where('email', $email)->where('active', true)->exists()) {
            PasswordBroker::sendResetLink(['email' => $email]);
        }

        return response()->json([
            'message' => "Si un compte existe avec cette adresse, un e-mail vient d'être envoyé avec un lien pour choisir un nouveau mot de passe. Pensez à regarder dans les courriers indésirables.",
        ]);
    }

    /** Nouveau mot de passe à partir du lien reçu par e-mail. */
    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);
        $data['email'] = strtolower($data['email']);

        $status = PasswordBroker::reset($data, function (User $user, string $password) {
            if (! $user->active) {
                throw ValidationException::withMessages(['email' => ['Ce compte est désactivé.']]);
            }
            $user->update(['password' => $password]);
            // Déconnecte tous les appareils.
            $user->tokens()->delete();
            auth()->setUser($user);
            AuditLog::record('reinitialisation_mot_de_passe', $user);
        });

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => ["Ce lien n'est plus valable : il a déjà servi ou a expiré (il reste valable 1 heure). Demandez-en un nouveau."],
            ]);
        }

        return response()->json(['message' => 'Votre mot de passe a été changé. Vous pouvez vous connecter.']);
    }

    private function present(User $u): array
    {
        return ['id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'role' => $u->role, 'has_member' => (bool) $u->member_id];
    }
}
