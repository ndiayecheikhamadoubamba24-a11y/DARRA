<?php

use App\Support\SpanishTexts;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLES = ['highlights', 'posts', 'albums', 'photos', 'videos', 'team_members', 'membership_questions'];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->text('es')->nullable());
        }
        SpanishTexts::fill();
    }

    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn('es'));
        }
    }
};
