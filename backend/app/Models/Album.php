<?php

namespace App\Models;

use App\Models\Concerns\HasSpanish;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Album extends Model
{
    use HasSpanish;

    public const SPANISH = ['title', 'description'];

    protected $fillable = ['title', 'slug', 'description', 'event_date', 'published_at'];

    protected function casts(): array
    {
        return ['event_date' => 'date:Y-m-d', 'published_at' => 'datetime'];
    }

    public function photos(): HasMany
    {
        return $this->hasMany(Photo::class)->orderBy('position')->orderBy('id');
    }

    public function cover(): HasOne
    {
        return $this->hasOne(Photo::class)->orderBy('position')->orderBy('id');
    }

    public function scopePublished(Builder $q): Builder
    {
        return $q->whereNotNull('published_at')->where('published_at', '<=', now());
    }
}
