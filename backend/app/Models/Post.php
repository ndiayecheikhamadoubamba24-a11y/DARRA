<?php

namespace App\Models;

use App\Models\Concerns\HasSpanish;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Post extends Model
{
    use HasSpanish;

    public const SPANISH = ['title', 'excerpt', 'body', 'location'];

    public const TYPES = ['actualite', 'activite'];

    protected $fillable = [
        'type', 'title', 'slug', 'excerpt', 'body', 'event_date', 'location', 'cover_path', 'published_at', 'author_id',
    ];

    protected $appends = ['cover_url'];

    protected function casts(): array
    {
        return ['event_date' => 'datetime', 'published_at' => 'datetime'];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function photos(): HasMany
    {
        return $this->hasMany(PostPhoto::class)->orderBy('position')->orderBy('id');
    }

    public function videos(): HasMany
    {
        return $this->hasMany(Video::class)->latest('id');
    }

    public function scopePublished(Builder $q): Builder
    {
        return $q->whereNotNull('published_at')->where('published_at', '<=', now());
    }

    public function getCoverUrlAttribute(): ?string
    {
        return $this->cover_path ? asset('storage/'.$this->cover_path) : null;
    }
}
