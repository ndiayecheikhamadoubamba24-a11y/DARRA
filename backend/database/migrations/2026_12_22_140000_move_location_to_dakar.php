<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Le Daara est à Dakar : on remplace les anciennes valeurs par défaut (si elles n'ont pas été modifiées). */
    public function up(): void
    {
        $defaults = [
            'tagline' => ['Îles Canaries, Espagne', 'Dakar, Sénégal'],
            'contact_address' => ['Tenerife, Îles Canaries, Espagne', 'Dakar, Sénégal'],
            'map_query' => ['Tenerife, Islas Canarias, España', 'Dakar, Sénégal'],
            'phone_country_code' => ['34', '221'],
            'welcome_text' => [
                "Une communauté unie autour de la foi, du savoir et de l'entraide, au cœur de Tenerife.",
                "Une communauté unie autour de la foi, du savoir et de l'entraide, au cœur de Dakar.",
            ],
        ];
        foreach ($defaults as $key => [$old, $new]) {
            DB::table('settings')->where('key', $key)->where('value', $old)->update(['value' => $new]);
        }
        Cache::forget('settings');
    }

    public function down(): void {}
};
