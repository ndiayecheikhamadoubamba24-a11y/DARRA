<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\MembershipRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;

class MembershipController extends Controller
{
    /**
     * Demande d'adhésion. Aucun compte n'est créé ici : l'administrateur décide.
     * La réponse ne dit jamais si l'adresse a déjà un compte ou une demande en cours.
     */
    public function store(Request $request)
    {
        // Champ piège anti-robots : doit rester vide.
        if ($request->filled('website')) {
            return response()->json(['ok' => true], 201);
        }

        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:80'],
            'last_name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['required', 'string', 'max:40', 'regex:/^(?=(?:\D*\d){8,15}\D*$)[\d\s+().-]+$/'],
            'address' => ['required', 'string', 'max:255'],
            'profession' => ['nullable', 'string', 'max:120'],
            'heard_from' => ['nullable', 'string', 'max:160'],
            'motivation' => ['required', 'string', 'max:3000'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'consent' => ['accepted'],
        ], [
            'required' => 'Cette information est obligatoire.',
            'email' => "Cette adresse e-mail n'est pas valable.",
            'phone.regex' => "Ce numéro de téléphone n'est pas valable.",
            'password.confirmed' => 'Les deux mots de passe ne sont pas identiques.',
            'password.min' => 'Le mot de passe doit avoir au moins 8 caractères.',
            'consent.accepted' => 'Votre accord est nécessaire pour envoyer la demande.',
        ]);
        unset($data['consent']);
        $data['email'] = strtolower($data['email']);

        $known = User::where('email', $data['email'])->exists()
            || MembershipRequest::where('email', $data['email'])->where('status', MembershipRequest::PENDING)->exists();
        if (! $known) {
            MembershipRequest::create($data);
        }

        return response()->json(['ok' => true], 201);
    }
}
