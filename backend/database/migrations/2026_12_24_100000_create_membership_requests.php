<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Demandes envoyées depuis « Faire partie du Daara », examinées par l'administrateur.
        Schema::create('membership_requests', function (Blueprint $table) {
            $table->id();
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->string('email', 160)->index();
            $table->string('phone', 40);
            $table->string('address')->nullable();
            $table->string('profession', 120)->nullable();
            $table->string('heard_from', 160)->nullable();
            $table->text('motivation');
            $table->string('password')->nullable(); // haché, effacé dès la décision
            $table->string('status', 20)->default('en_attente')->index();
            $table->string('decision_note', 500)->nullable();
            $table->foreignId('member_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });

        // Un compte peut être relié à une fiche membre : la personne voit alors ses cotisations.
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('member_id')->nullable()->unique()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('member_id');
        });
        Schema::dropIfExists('membership_requests');
    }
};
