<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\MembershipQuestion;
use Illuminate\Http\Request;

class MembershipQuestionController extends Controller
{
    public function index()
    {
        return MembershipQuestion::orderBy('position')->orderBy('id')->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['position'] ??= (int) MembershipQuestion::max('position') + 1;
        $question = MembershipQuestion::create($data);
        AuditLog::record('creation', $question, ['question' => $question->question]);

        return response()->json($question->fresh(), 201);
    }

    public function update(Request $request, MembershipQuestion $membershipQuestion)
    {
        $membershipQuestion->update($this->validated($request, partial: true));
        if ($membershipQuestion->wasChanged(['question', 'options', 'multiple', 'required', 'visible', 'es'])) {
            AuditLog::record('modification', $membershipQuestion, ['question' => $membershipQuestion->question]);
        }

        return $membershipQuestion;
    }

    /** Les réponses déjà reçues gardent leur propre copie de la question. */
    public function destroy(MembershipQuestion $membershipQuestion)
    {
        AuditLog::record('suppression', $membershipQuestion, ['question' => $membershipQuestion->question]);
        $membershipQuestion->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'question' => [$req, 'string', 'max:200'],
            'options' => [$req, 'array', 'min:2', 'max:12'],
            'options.*' => ['required', 'string', 'max:120', 'distinct:ignore_case'],
            'multiple' => ['sometimes', 'boolean'],
            'required' => ['sometimes', 'boolean'],
            'visible' => ['sometimes', 'boolean'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'es' => ['sometimes', 'nullable', 'array:question,options'],
            'es.question' => ['nullable', 'string', 'max:200'],
            'es.options' => ['nullable', 'array', 'max:12'],
            'es.options.*' => ['nullable', 'string', 'max:120', 'distinct:ignore_case'],
        ], [
            'options.min' => 'Proposez au moins 2 réponses.',
            'options.required' => 'Proposez au moins 2 réponses.',
            'options.max' => 'Proposez 12 réponses au maximum.',
            'options.*.distinct' => 'Deux réponses sont identiques.',
            'es.options.*.distinct' => 'Deux réponses en espagnol sont identiques.',
            'options.*.max' => 'Une réponse est trop longue (120 caractères au maximum).',
        ]);
    }
}
