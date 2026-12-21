<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Member extends Model
{
    use HasFactory;

    public const STATUS_UP_TO_DATE = 'a_jour';
    public const STATUS_LATE = 'en_retard';
    public const STATUS_INACTIVE = 'inactif';

    protected $fillable = [
        'first_name', 'last_name', 'phone', 'address', 'joined_at', 'photo_path', 'active', 'notes', 'reminders_enabled',
    ];

    protected $hidden = ['photo_path'];

    protected $appends = ['full_name', 'has_photo'];

    public function getHasPhotoAttribute(): bool
    {
        return (bool) $this->photo_path;
    }

    protected function casts(): array
    {
        return [
            'joined_at' => 'date:Y-m-d',
            'active' => 'boolean',
            'reminders_enabled' => 'boolean',
        ];
    }

    public function reminders(): HasMany
    {
        return $this->hasMany(Reminder::class);
    }

    public function contributions(): HasMany
    {
        return $this->hasMany(Contribution::class);
    }

    /** Versements valides (non annulés). */
    public function validContributions(): HasMany
    {
        return $this->hasMany(Contribution::class)->whereNull('cancelled_at');
    }

    public function getFullNameAttribute(): string
    {
        return trim($this->first_name.' '.$this->last_name);
    }

    /**
     * Statut du membre pour une période donnée (AAAA-MM) :
     * inactif, à jour ou en retard. $paidForPeriod est le total versé pour cette période,
     * $monthlyFee le montant attendu (0 = n'importe quel versement suffit).
     */
    public function statusFor(string $period, float $paidForPeriod, float $monthlyFee = 0): string
    {
        if (! $this->active) {
            return self::STATUS_INACTIVE;
        }

        // Un membre inscrit après la période n'est pas en retard pour celle-ci.
        if ($this->joined_at && $this->joined_at->format('Y-m') > $period) {
            return self::STATUS_UP_TO_DATE;
        }

        $ok = $monthlyFee > 0 ? $paidForPeriod + 0.001 >= $monthlyFee : $paidForPeriod > 0;

        return $ok ? self::STATUS_UP_TO_DATE : self::STATUS_LATE;
    }
}
