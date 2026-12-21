<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Model as EloquentModel;

class AuditLog extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['user_id', 'action', 'subject_type', 'subject_id', 'changes', 'ip'];

    protected function casts(): array
    {
        return ['changes' => 'array', 'created_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function record(string $action, EloquentModel|string $subject, ?array $changes = null): self
    {
        $isModel = $subject instanceof EloquentModel;

        return self::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'subject_type' => $isModel ? class_basename($subject) : $subject,
            'subject_id' => $isModel ? $subject->getKey() : null,
            'changes' => $changes,
            'ip' => request()?->ip(),
        ]);
    }
}
