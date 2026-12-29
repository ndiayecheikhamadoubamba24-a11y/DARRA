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

    /** Textes qui ont une version espagnole, enregistrée sous « clé_es ». */
    public const SPANISH_KEYS = [
        'tagline', 'slogan', 'welcome_title', 'welcome_text', 'hero_quote', 'home_quote', 'about_history', 'about_values',
        'about_mission', 'about_organization', 'contact_address',
    ];

    public static function spanishKeys(): array
    {
        return array_map(fn ($k) => $k.'_es', self::SPANISH_KEYS);
    }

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
        if (app()->getLocale() === 'es') {
            foreach (self::SPANISH_KEYS as $k) {
                // Un texte français vide est caché du site : sa traduction aussi.
                if (filled($out[$k] ?? null) && filled($all[$k.'_es'] ?? null)) {
                    $out[$k] = $all[$k.'_es'];
                }
            }
        }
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
