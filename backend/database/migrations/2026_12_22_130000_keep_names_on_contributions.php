<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Un compte de responsable peut être supprimé définitivement :
     * l'historique des paiements garde le nom de la personne qui a saisi ou annulé.
     */
    public function up(): void
    {
        Schema::table('contributions', function (Blueprint $table) {
            $table->string('recorded_by_name')->nullable()->after('recorded_by');
            $table->string('cancelled_by_name')->nullable()->after('cancelled_by');
        });

        DB::table('contributions')->orderBy('id')->chunkById(500, function ($rows) {
            $names = DB::table('users')->pluck('name', 'id');
            foreach ($rows as $c) {
                DB::table('contributions')->where('id', $c->id)->update([
                    'recorded_by_name' => $names[$c->recorded_by] ?? null,
                    'cancelled_by_name' => $c->cancelled_by ? ($names[$c->cancelled_by] ?? null) : null,
                ]);
            }
        });

        Schema::table('contributions', function (Blueprint $table) {
            $table->dropForeign(['recorded_by']);
            $table->dropForeign(['cancelled_by']);
        });
        Schema::table('contributions', function (Blueprint $table) {
            $table->unsignedBigInteger('recorded_by')->nullable()->change();
            $table->foreign('recorded_by')->references('id')->on('users')->nullOnDelete();
            $table->foreign('cancelled_by')->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('contributions', function (Blueprint $table) {
            $table->dropColumn(['recorded_by_name', 'cancelled_by_name']);
        });
    }
};
