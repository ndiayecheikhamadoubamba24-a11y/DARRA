<?php

namespace App\Models;

use App\Models\Concerns\HasSpanish;
use Illuminate\Database\Eloquent\Model;

class TeamMember extends Model
{
    use HasSpanish;

    public const SPANISH = ['role_title', 'bio'];

    protected $fillable = ['name', 'role_title', 'bio', 'photo_path', 'position', 'visible'];

    protected $hidden = ['photo_path'];

    protected $appends = ['photo_url'];

    protected function casts(): array
    {
        return ['visible' => 'boolean', 'position' => 'integer'];
    }

    public function getPhotoUrlAttribute(): ?string
    {
        return $this->photo_path ? asset('storage/'.$this->photo_path) : null;
    }
}
