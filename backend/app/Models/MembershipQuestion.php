<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MembershipQuestion extends Model
{
    protected $fillable = ['question', 'options', 'multiple', 'required', 'visible', 'position'];

    protected function casts(): array
    {
        return ['options' => 'array', 'multiple' => 'boolean', 'required' => 'boolean', 'visible' => 'boolean'];
    }

    /** Questions affichées dans le formulaire, dans l'ordre. */
    public static function shown()
    {
        return self::where('visible', true)->orderBy('position')->orderBy('id')->get();
    }
}
