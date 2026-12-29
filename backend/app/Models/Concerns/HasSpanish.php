<?php

namespace App\Models\Concerns;

/**
 * Version espagnole facultative des textes d'une fiche (colonne « es »).
 * Sur le site en espagnol, elle remplace le français ; un texte non traduit reste en français.
 * Les champs concernés sont dans la constante SPANISH du modèle.
 */
trait HasSpanish
{
    public function initializeHasSpanish(): void
    {
        $this->mergeFillable(['es']);
        $this->mergeCasts(['es' => 'json:unicode']);
    }

    public function toArray(): array
    {
        $out = parent::toArray();
        if (request()->is('api/admin/*')) {
            return $out;
        }
        unset($out['es']);
        if (app()->getLocale() === 'es') {
            foreach (static::SPANISH as $field) {
                if (filled($this->es[$field] ?? null)) {
                    $out[$field] = $this->es[$field];
                }
            }
        }

        return $out;
    }

    /** Règles de validation des textes espagnols, reprises de celles du français (toujours facultatifs). */
    public static function spanishRules(array $rules): array
    {
        $out = ['es' => ['sometimes', 'nullable', 'array:'.implode(',', static::SPANISH)]];
        foreach (static::SPANISH as $field) {
            if (isset($rules[$field])) {
                $out['es.'.$field] = ['nullable', ...array_diff($rules[$field], ['required', 'sometimes', 'nullable'])];
            }
        }

        return $rules + $out;
    }
}
