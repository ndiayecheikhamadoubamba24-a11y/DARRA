<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Le Daara est à Tenerife, en Espagne. Les textes déjà modifiés par les responsables ne sont pas touchés. */
    public function up(): void
    {
        $defaults = [
            'tagline' => ['Dakar, Sénégal', 'Tenerife, Espagne'],
            'contact_address' => ['Dakar, Sénégal', 'Tenerife, Îles Canaries, Espagne'],
            'map_query' => ['Dakar, Sénégal', 'Tenerife, Islas Canarias, España'],
            'phone_country_code' => ['221', '34'],
            'welcome_text' => [
                "Une communauté unie autour de la foi, du savoir et de l'entraide, au cœur de Dakar.",
                "Une communauté unie autour de la foi, du savoir et de l'entraide, à Tenerife, en Espagne.",
            ],
        ];
        foreach ($defaults as $key => [$old, $new]) {
            DB::table('settings')->where('key', $key)->where('value', $old)->update(['value' => $new]);
        }

        $history = DB::table('settings')->where('key', 'about_history')->value('value');
        if ($history) {
            DB::table('settings')->where('key', 'about_history')->update(['value' => str_replace(
                'rassemble à Dakar les fidèles', 'rassemble à Tenerife, aux Îles Canaries, en Espagne, les fidèles', $history)]);
        }
        foreach (DB::table('highlights')->where('body', 'like', '%au quotidien, à Dakar.%')->get(['id', 'body']) as $row) {
            DB::table('highlights')->where('id', $row->id)->update([
                'body' => str_replace('au quotidien, à Dakar.', 'au quotidien, à Tenerife, en Espagne.', $row->body), 'updated_at' => now(),
            ]);
        }
        Cache::forget('settings');
    }

    public function down(): void {}
};
