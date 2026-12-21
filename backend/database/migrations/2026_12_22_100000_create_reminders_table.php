<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('members', function (Blueprint $table) {
            // Consentement du membre à recevoir des rappels WhatsApp (désactivable à tout moment).
            $table->boolean('reminders_enabled')->default(true)->after('active');
        });

        Schema::create('reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('member_id')->constrained()->cascadeOnDelete();
            $table->char('period', 7)->index();
            $table->string('channel', 20)->default('whatsapp');
            // lien = message préparé et ouvert dans WhatsApp par un responsable ; api = envoyé par l'API WhatsApp Cloud
            $table->string('mode', 10);
            // ouvert (lien) | envoye | echec
            $table->string('status', 10);
            $table->string('phone', 40);
            $table->text('message');
            $table->string('provider_id')->nullable();
            $table->text('error')->nullable();
            $table->boolean('automatic')->default(false);
            $table->foreignId('sent_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['member_id', 'period']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reminders');
        Schema::table('members', fn (Blueprint $t) => $t->dropColumn('reminders_enabled'));
    }
};
