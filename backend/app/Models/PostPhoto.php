<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PostPhoto extends Model
{
    protected $fillable = ['post_id', 'path', 'caption', 'position'];

    protected $hidden = ['path'];

    protected $appends = ['url'];

    public function getUrlAttribute(): string
    {
        return asset('storage/'.$this->path);
    }
}
