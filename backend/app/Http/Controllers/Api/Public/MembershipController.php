<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\MembershipQuestion;
use App\Models\MembershipRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class MembershipController extends Controller
{
    /** Questions à choix du formulaire. */
    public function questions()
    {
        return MembershipQuestion::shown()->map(fn ($q) => [
            'options' => $q->localizedOptions(),
        ] + collect($q->toArray())->only(['id', 'question', 'multiple', 'required'])->all());
    }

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
            'answers' => ['nullable', 'array'],
            'motivation' => ['nullable', 'string', 'max:3000'],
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
        $data['answers'] = $this->answers($data['answers'] ?? []);
        unset($data['consent']);
        $data['email'] = strtolower($data['email']);

        $known = User::where('email', $data['email'])->exists()
            || MembershipRequest::where('email', $data['email'])->where('status', MembershipRequest::PENDING)->exists();
        if (! $known) {
            MembershipRequest::create($data);
        }

        return response()->json(['ok' => true], 201);
    }

    /**
     * Vérifie les réponses ({id de la question: [choix, …]}) et garde le texte des questions avec.
     *
     * @return array<int, array{question: string, answers: array<int, string>}>
     */
    private function answers(array $given): array
    {
        $errors = [];
        $result = [];
        foreach (MembershipQuestion::shown() as $q) {
            $choices = array_values(array_unique(array_filter((array) ($given[$q->id] ?? []), 'is_string')));
            // Formulaire en espagnol : les responsables lisent toujours les réponses en français.
            $french = array_combine($q->localizedOptions(), $q->options);
            $choices = array_map(fn ($c) => $french[$c] ?? $c, $choices);
            if (array_diff($choices, $q->options) || (! $q->multiple && count($choices) > 1)) {
                $errors["answers.{$q->id}"] = ['Choisissez une des réponses proposées.'];
            } elseif (! $choices && $q->required) {
                $errors["answers.{$q->id}"] = ['Choisissez une réponse.'];
            } elseif ($choices) {
                $result[] = ['question' => $q->question, 'answers' => $choices];
            }
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        return $result;
    }
}
