<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Remplace l'ancien texte « Notre histoire » (Tenerife) s'il n'a pas été personnalisé. */
    public function up(): void
    {
        DB::table('settings')->where('key', 'about_history')
            ->where('value', 'like', '%installés à Tenerife, aux Îles Canaries%')
            ->update(['value' => "Le Daara Touba Tenerife rassemble à Dakar les fidèles de la communauté mouride autour de l'enseignement de Cheikh Ahmadou Bamba : la foi, le travail et la solidarité.\n\nNous nous retrouvons pour la lecture du Coran et des khassaïdes, l'éducation des enfants et l'entraide entre les membres."]);
        Cache::forget('settings');
    }

    public function down(): void {}
};
