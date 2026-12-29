<?php

namespace App\Models;

use App\Models\Concerns\HasSpanish;
use Illuminate\Database\Eloquent\Model;

class Highlight extends Model
{
    use HasSpanish;

    public const SPANISH = ['eyebrow', 'title', 'body', 'link_label'];

    public const PLACEMENTS = ['section', 'activity'];

    /** Dessins 3D proposés quand une activité n'a pas de photo. */
    public const ICONS = ['coran', 'causerie', 'social', 'jeunesse'];

    protected $fillable = ['placement', 'icon', 'eyebrow', 'title', 'body', 'image_path', 'link_label', 'link_url', 'position', 'visible'];

    protected $hidden = ['image_path'];

    protected $appends = ['image_url'];

    /** Éléments visibles d'un emplacement, dans l'ordre choisi. */
    public function scopeShown($query, string $placement)
    {
        return $query->where('placement', $placement)->where('visible', true)->orderBy('position')->orderBy('id');
    }

    protected function casts(): array
    {
        return ['visible' => 'boolean', 'position' => 'integer'];
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path ? asset('storage/'.$this->image_path) : null;
    }
}
