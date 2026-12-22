<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Les cartes « Nos activités » partagent la table des sections de l'accueil. */
    public function up(): void
    {
        Schema::table('highlights', function (Blueprint $table) {
            $table->string('placement', 20)->default('section')->index();
            $table->string('icon', 20)->nullable();
        });

        // Titre d'accueil par défaut plus court ; un titre personnalisé n'est pas touché.
        DB::table('settings')->where('key', 'welcome_title')
            ->where('value', 'Bienvenue au Daara Touba Tenerife')
            ->update(['value' => 'Daara Touba Tenerife']);
        Cache::forget('settings');
    }

    public function down(): void
    {
        DB::table('highlights')->where('placement', 'activity')->delete();
        Schema::table('highlights', function (Blueprint $table) {
            $table->dropIndex(['placement']);
        });
        Schema::table('highlights', function (Blueprint $table) {
            $table->dropColumn(['placement', 'icon']);
        });
    }
};
