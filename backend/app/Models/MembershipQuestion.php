<?php

namespace App\Models;

use App\Models\Concerns\HasSpanish;
use Illuminate\Database\Eloquent\Model;

class MembershipQuestion extends Model
{
    use HasSpanish;

    public const SPANISH = ['question'];

    protected $fillable = ['question', 'options', 'multiple', 'required', 'visible', 'position'];

    protected function casts(): array
    {
        return ['options' => 'array', 'multiple' => 'boolean', 'required' => 'boolean', 'visible' => 'boolean'];
    }

    /** Réponses proposées dans la langue du site (le français reste la référence enregistrée). */
    public function localizedOptions(): array
    {
        $spanish = app()->getLocale() === 'es' ? ($this->es['options'] ?? []) : [];

        return array_map(fn ($option, $i) => filled($spanish[$i] ?? null) ? $spanish[$i] : $option, $this->options, array_keys($this->options));
    }

    /** Questions affichées dans le formulaire, dans l'ordre. */
    public static function shown()
    {
        return self::where('visible', true)->orderBy('position')->orderBy('id')->get();
    }
}
