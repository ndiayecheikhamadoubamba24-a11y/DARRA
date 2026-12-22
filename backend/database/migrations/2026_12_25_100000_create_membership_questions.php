<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Questions à choix du formulaire « Faire partie du Daara », modifiables dans l'administration.
        Schema::create('membership_questions', function (Blueprint $table) {
            $table->id();
            $table->string('question', 200);
            $table->json('options');
            $table->boolean('multiple')->default(false);
            $table->boolean('required')->default(true);
            $table->boolean('visible')->default(true);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::table('membership_requests', function (Blueprint $table) {
            // Copie des questions et des réponses : elle reste lisible même si une question change ensuite.
            $table->json('answers')->nullable();
            $table->text('motivation')->nullable()->change();
        });

        $questions = [
            ['Quelle est votre situation ?', false, ['Élève ou étudiant(e)', 'Salarié(e)', 'Commerçant(e) ou à mon compte', 'Sans emploi', 'Autre']],
            ['Comment avez-vous connu le Daara ?', false, ['Par un membre du Daara', 'Par la famille ou un ami', 'Lors d\'un événement', 'Sur Internet ou les réseaux sociaux', 'Autre']],
            ['Pourquoi souhaitez-vous rejoindre le Daara ?', true, ['Apprendre le Coran', 'Apprendre les khassaïdes', 'Vivre ma foi avec une communauté', 'Aider et participer à l\'entraide', 'Participer aux événements']],
            ['À quelles activités aimeriez-vous participer ?', true, ['Enseignement coranique', 'Causeries religieuses', 'Actions sociales', 'Activités pour la jeunesse', 'Sport']],
            ['Quand êtes-vous disponible ?', true, ['En semaine, la journée', 'En semaine, le soir', 'Le week-end', 'Seulement pour les grands événements']],
        ];
        foreach ($questions as $i => [$question, $multiple, $options]) {
            DB::table('membership_questions')->insert([
                'question' => $question, 'multiple' => $multiple, 'options' => json_encode($options, JSON_UNESCAPED_UNICODE),
                'position' => $i + 1, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        DB::table('membership_requests')->whereNull('motivation')->update(['motivation' => '']);
        Schema::table('membership_requests', function (Blueprint $table) {
            $table->dropColumn('answers');
            $table->text('motivation')->nullable(false)->change();
        });
        Schema::dropIfExists('membership_questions');
    }
};
