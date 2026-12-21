<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    protected $primaryKey = 'key';
    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['key', 'value'];

    /** Paramètres visibles sur le site public. */
    public const PUBLIC_KEYS = [
        'site_name', 'tagline', 'welcome_title', 'welcome_text', 'about_history', 'about_values',
        'about_mission', 'about_organization', 'contact_phone', 'contact_email', 'contact_address',
        'contact_whatsapp', 'map_query', 'facebook_url', 'youtube_url', 'instagram_url', 'tiktok_url',
    ];

    /** Paramètres réservés à l'administration. */
    public const PRIVATE_KEYS = [
        'monthly_fee', 'currency',
        // Rappels WhatsApp
        'reminder_template', 'reminder_auto', 'reminder_day', 'phone_country_code',
    ];

    public static function allValues(): array
    {
        return Cache::rememberForever('settings', fn () => self::query()->pluck('value', 'key')->all());
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return self::allValues()[$key] ?? $default;
    }

    public static function put(array $values): void
    {
        foreach ($values as $k => $v) {
            self::updateOrCreate(['key' => $k], ['value' => $v]);
        }
        Cache::forget('settings');
    }
}
