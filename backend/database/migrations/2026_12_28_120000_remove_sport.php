<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Le Daara ne propose pas de sport : l'activité et la réponse du formulaire d'adhésion sont retirées. */
    public function up(): void
    {
        DB::table('highlights')->where('placement', 'activity')->where('icon', 'sport')->delete();

        foreach (DB::table('membership_questions')->get(['id', 'options']) as $question) {
            $options = json_decode($question->options, true);
            $kept = array_values(array_filter($options, fn ($o) => $o !== 'Sport'));
            if ($kept !== $options) {
                DB::table('membership_questions')->where('id', $question->id)
                    ->update(['options' => json_encode($kept, JSON_UNESCAPED_UNICODE), 'updated_at' => now()]);
            }
        }
    }
};
