<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MembershipRequest extends Model
{
    public const PENDING = 'en_attente';
    public const ACCEPTED = 'acceptee';
    public const REFUSED = 'refusee';

    protected $fillable = [
        'first_name', 'last_name', 'email', 'phone', 'address', 'profession', 'heard_from', 'motivation', 'answers',
        'password', 'status', 'decision_note', 'member_id', 'reviewed_by', 'reviewed_at',
    ];

    protected $hidden = ['password'];

    protected $appends = ['full_name'];

    protected function casts(): array
    {
        return ['password' => 'hashed', 'answers' => 'array', 'reviewed_at' => 'datetime'];
    }

    public function getFullNameAttribute(): string
    {
        return trim($this->first_name.' '.$this->last_name);
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
