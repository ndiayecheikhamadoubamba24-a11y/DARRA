<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contributions', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 30)->unique();
            $table->foreignId('member_id')->constrained()->restrictOnDelete();
            $table->decimal('amount', 10, 2);
            $table->date('paid_at');
            // Période concernée, au format AAAA-MM (ex. 2026-12)
            $table->char('period', 7)->index();
            $table->string('method', 20); // especes | virement | mobile_money
            $table->text('note')->nullable();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            // Un paiement n'est jamais supprimé : il peut seulement être annulé, avec trace.
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('cancel_reason')->nullable();
            $table->timestamps();

            $table->index(['member_id', 'paid_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contributions');
    }
};
