<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Passage à l'euro, seulement si aucune cotisation n'a encore été saisie : les montants ne sont pas convertis. */
    public function up(): void
    {
        if (DB::table('contributions')->exists()) {
            return;
        }
        DB::table('settings')->where('key', 'currency')->where('value', 'FCFA')->update(['value' => '€']);
        Cache::forget('settings');
    }

    public function down(): void {}
};
