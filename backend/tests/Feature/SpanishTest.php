<?php

namespace Tests\Feature;

use App\Models\Highlight;
use App\Models\MembershipQuestion;
use App\Models\MembershipRequest;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SpanishTest extends TestCase
{
    use RefreshDatabase;

    private const ES = ['Accept-Language' => 'es'];

    public function test_starting_content_is_fully_translated(): void
    {
        Storage::fake('public');
        $this->seed();

        foreach (['settings', 'highlights', 'activities', 'membership/questions'] as $path) {
            $fr = $this->getJson("/api/public/$path")->assertOk()->json();
            $es = $this->getJson("/api/public/$path", self::ES)->assertOk()->json();
            $this->assertNotEquals($fr, $es, $path);
            $this->assertStringNotContainsString('"es"', json_encode($fr));
            $this->assertStringNotContainsString('_es"', json_encode([$fr, $es]));
        }
        // Aucun texte de départ ne reste en français.
        foreach (Highlight::all() as $h) {
            $this->assertSame(array_keys(array_filter($h->only(Highlight::SPANISH))), array_keys($h->es), $h->title);
        }
        foreach (Post::all() as $p) {
            $this->assertSame(array_keys(array_filter($p->only(Post::SPANISH))), array_keys($p->es), $p->title);
        }
        foreach (MembershipQuestion::all() as $q) {
            $this->assertCount(count($q->options), array_filter($q->es['options']), $q->question);
        }
        $this->getJson('/api/public/settings', self::ES)->assertJsonPath('tagline', 'Tenerife, España');
        $this->getJson('/api/public/settings')->assertJsonPath('tagline', 'Tenerife, Espagne');
    }

    public function test_responsables_write_spanish_and_untranslated_text_stays_french(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $id = $this->postJson('/api/admin/highlights', ['title' => 'Bonjour', 'body' => 'Texte', 'es' => ['title' => 'Hola', 'body' => '']])
            ->assertCreated()->assertJsonPath('es.title', 'Hola')->json('id');
        $this->postJson('/api/admin/highlights', ['title' => 'X', 'es' => ['title' => str_repeat('a', 161)]])->assertJsonValidationErrors('es.title');
        // L'administration voit toujours le français, même avec un navigateur en espagnol.
        $this->getJson('/api/admin/highlights', self::ES)->assertJsonPath('0.title', 'Bonjour');

        $this->getJson('/api/public/highlights', self::ES)->assertJsonPath('0.title', 'Hola')->assertJsonPath('0.body', 'Texte');
        $this->getJson('/api/public/highlights')->assertJsonPath('0.title', 'Bonjour');

        $this->putJson("/api/admin/highlights/$id", ['visible' => true])->assertJsonPath('es.title', 'Hola');
        $this->putJson('/api/admin/settings', ['slogan' => 'Apprendre', 'slogan_es' => 'Aprender'])->assertOk()->assertJsonPath('slogan_es', 'Aprender');
        $this->getJson('/api/public/settings', self::ES)->assertJsonPath('slogan', 'Aprender');

        Post::create(['type' => 'actualite', 'title' => 'Prière', 'slug' => 'priere', 'published_at' => now()->subDay(), 'es' => ['title' => 'Oración']]);
        $this->getJson('/api/public/posts?q=Oración', self::ES)->assertJsonPath('total', 1)->assertJsonPath('data.0.title', 'Oración');
    }

    public function test_spanish_application_is_stored_in_french_with_spanish_errors(): void
    {
        Storage::fake('public');
        $this->seed();
        $form = ['first_name' => 'Awa', 'last_name' => 'Fall', 'email' => 'awa@example.org', 'phone' => '612345678', 'address' => 'Adeje',
            'consent' => true, 'password' => 'motdepasse1', 'password_confirmation' => 'motdepasse1'];
        $questions = $this->getJson('/api/public/membership/questions', self::ES)->json();
        $form['answers'] = collect($questions)->mapWithKeys(fn ($q) => [$q['id'] => [$q['options'][0]]])->all();
        $this->assertSame('Estudiante', $questions[0]['options'][0]);

        $this->postJson('/api/public/membership', ['phone' => '1'] + $form, self::ES)
            ->assertUnprocessable()->assertJsonPath('errors.phone.0', 'Este número de teléfono no es válido.');
        $this->postJson('/api/public/contact', [], self::ES)->assertJsonPath('errors.name.0', 'Este dato es obligatorio.');
        $this->postJson('/api/public/contact', [])->assertJsonPath('errors.name.0', 'Cette information est obligatoire.');
        $this->postJson('/api/auth/login', ['email' => 'x@example.org', 'password' => 'x'], self::ES)
            ->assertJsonPath('errors.email.0', 'Correo o contraseña incorrectos.');

        $this->postJson('/api/public/membership', $form, self::ES)->assertCreated();
        $saved = MembershipRequest::first()->answers;
        $this->assertSame(['question' => 'Quelle est votre situation ?', 'answers' => ['Élève ou étudiant(e)']], $saved[0]);
    }
}
