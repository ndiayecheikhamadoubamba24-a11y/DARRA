<?php

namespace App\Models;

use App\Models\Concerns\HasSpanish;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Photo extends Model
{
    use HasSpanish;

    public const SPANISH = ['caption'];

    protected $fillable = ['album_id', 'path', 'caption', 'position'];

    protected $appends = ['url'];

    public function album(): BelongsTo
    {
        return $this->belongsTo(Album::class);
    }

    public function getUrlAttribute(): string
    {
        return asset('storage/'.$this->path);
    }
}
