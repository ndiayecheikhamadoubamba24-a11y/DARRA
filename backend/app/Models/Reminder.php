<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reminder extends Model
{
    protected $fillable = [
        'member_id', 'period', 'channel', 'mode', 'status', 'phone', 'message',
        'provider_id', 'error', 'automatic', 'sent_by',
    ];

    protected function casts(): array
    {
        return ['automatic' => 'boolean'];
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sent_by');
    }
}
