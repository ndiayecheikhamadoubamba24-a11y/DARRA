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
        'currency', 'site_name', 'tagline', 'slogan', 'welcome_title', 'welcome_text', 'hero_quote', 'home_quote', 'about_history', 'about_values',
        'about_mission', 'about_organization', 'contact_phone', 'contact_email', 'contact_address',
        'contact_whatsapp', 'map_query', 'facebook_url', 'youtube_url', 'instagram_url', 'tiktok_url',
    ];

    /** Paramètres réservés à l'administration. */
    public const PRIVATE_KEYS = [
        'monthly_fee',
        // Rappels WhatsApp
        'reminder_template', 'reminder_auto', 'reminder_day', 'phone_country_code',
    ];

    /** Images du site envoyées depuis l'administration (clé => dossier). */
    public const IMAGE_KEYS = ['logo' => 'site', 'hero_image' => 'site', 'about_image' => 'site'];

    /** Paramètres publics + adresses des images. */
    public static function publicValues(): array
    {
        $all = self::allValues();
        $out = array_intersect_key($all, array_flip(self::PUBLIC_KEYS));
        foreach (array_keys(self::IMAGE_KEYS) as $k) {
            $path = $all[$k.'_path'] ?? null;
            $out[$k.'_url'] = $path ? asset('storage/'.$path) : null;
        }

        return $out;
    }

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
