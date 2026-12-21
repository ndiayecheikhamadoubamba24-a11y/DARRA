<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Contribution extends Model
{
    use HasFactory;

    public const METHODS = ['especes', 'virement', 'mobile_money'];

    public const METHOD_LABELS = [
        'especes' => 'Espèces',
        'virement' => 'Virement',
        'mobile_money' => 'Mobile money',
    ];

    protected $fillable = [
        'receipt_number', 'member_id', 'amount', 'paid_at', 'period', 'method', 'note',
        'recorded_by', 'cancelled_at', 'cancelled_by', 'cancel_reason',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_at' => 'date:Y-m-d',
            'cancelled_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Contribution $c) {
            if (! $c->receipt_number) {
                $c->receipt_number = 'TMP-'.bin2hex(random_bytes(6));
            }
        });

        static::created(function (Contribution $c) {
            if (str_starts_with($c->receipt_number, 'TMP-')) {
                $c->receipt_number = sprintf('DTT-%s-%05d', $c->paid_at->format('Y'), $c->id);
                $c->saveQuietly();
            }
        });

        // Interdiction de la suppression : l'historique est inaltérable.
        static::deleting(fn () => false);
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function canceller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function scopeValid(Builder $q): Builder
    {
        return $q->whereNull('cancelled_at');
    }

    public function getMethodLabelAttribute(): string
    {
        return self::METHOD_LABELS[$this->method] ?? $this->method;
    }
}
