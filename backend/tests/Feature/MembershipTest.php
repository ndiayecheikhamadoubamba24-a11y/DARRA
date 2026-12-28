<?php

namespace Tests\Feature;

use App\Models\Contribution;
use App\Models\Member;
use App\Models\MembershipQuestion;
use App\Models\MembershipRequest;
use App\Models\User;
use App\Notifications\MembershipDecision;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MembershipTest extends TestCase
{
    use RefreshDatabase;

    private function form(array $over = []): array
    {
        return $over + [
            'first_name' => 'Awa', 'last_name' => 'Sarr', 'email' => 'Awa@Exemple.test', 'phone' => '612 34 56 78',
            'address' => 'Santa Cruz de Tenerife', 'answers' => $this->choices(), 'consent' => true,
            'password' => 'secret-awa-1', 'password_confirmation' => 'secret-awa-1',
        ];
    }

    /** Première réponse de chaque question. */
    private function choices(): array
    {
        return MembershipQuestion::shown()->mapWithKeys(fn ($q) => [$q->id => [$q->options[0]]])->all();
    }

    public function test_choice_questions(): void
    {
        $questions = $this->getJson('/api/public/membership/questions')->assertOk()->assertJsonCount(5)->json();
        $single = collect($questions)->firstWhere('multiple', false);
        $multi = collect($questions)->firstWhere('multiple', true);

        $send = fn (array $answers) => $this->postJson('/api/public/membership', $this->form(['answers' => $answers + $this->choices()]));
        $send([$single['id'] => []])->assertJsonValidationErrors("answers.{$single['id']}");
        $send([$single['id'] => ['Réponse inventée']])->assertJsonValidationErrors("answers.{$single['id']}");
        $send([$single['id'] => array_slice($single['options'], 0, 2)])->assertJsonValidationErrors("answers.{$single['id']}");
        $send([$multi['id'] => array_slice($multi['options'], 0, 2)])->assertCreated();

        // La copie reste intacte quand l'administrateur change ou supprime la question.
        Sanctum::actingAs(User::factory()->create());
        $this->putJson("/api/admin/membership-questions/{$multi['id']}", ['options' => ['Seule']])->assertJsonValidationErrors('options');
        $this->putJson("/api/admin/membership-questions/{$single['id']}", ['visible' => false])->assertOk();
        $this->deleteJson("/api/admin/membership-questions/{$multi['id']}")->assertNoContent();
        $this->postJson('/api/admin/membership-questions', ['question' => 'Nouvelle ?', 'options' => ['Oui', 'Non']])->assertCreated();
        $this->getJson('/api/public/membership/questions')->assertJsonCount(4);
        $saved = collect($this->getJson('/api/admin/membership-requests')->json('data.0.answers'));
        $this->assertSame(array_slice($multi['options'], 0, 2), $saved->firstWhere('question', $multi['question'])['answers']);

        Sanctum::actingAs(User::factory()->create(['role' => 'editeur']));
        $this->getJson('/api/admin/membership-questions')->assertForbidden();
    }

    private function pay(Member $m, User $by): Contribution
    {
        return Contribution::create(['member_id' => $m->id, 'amount' => 5000, 'paid_at' => now(), 'period' => now()->format('Y-m'),
            'method' => 'especes', 'recorded_by' => $by->id]);
    }

    public function test_request_then_acceptance_then_member_login(): void
    {
        Notification::fake();
        $login = ['email' => 'awa@exemple.test', 'password' => 'secret-awa-1'];

        $this->postJson('/api/public/membership', $this->form())->assertCreated()->assertExactJson(['ok' => true]);
        $this->assertSame(0, User::count(), 'aucun compte avant validation');
        $this->assertSame(0, Member::count());
        $this->assertStringContainsString("en cours d'examen", $this->postJson('/api/auth/login', $login)->assertStatus(422)->json('errors.email.0'));
        $this->assertStringContainsString('incorrect', $this->postJson('/api/auth/login', ['password' => 'faux'] + $login)->json('errors.email.0'));

        $admin = User::factory()->create();
        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/dashboard')->assertJsonPath('pending_requests', 1);
        $list = $this->getJson('/api/admin/membership-requests')->assertOk()->assertJsonPath('data.0.full_name', 'Awa Sarr');
        $this->assertArrayNotHasKey('password', $list->json('data.0'));

        $id = $list->json('data.0.id');
        $this->postJson("/api/admin/membership-requests/$id/accept")->assertOk()->assertJsonPath('status', 'acceptee');
        $this->postJson("/api/admin/membership-requests/$id/accept")->assertStatus(422);
        $this->assertNull(MembershipRequest::find($id)->password);
        Notification::assertSentOnDemand(MembershipDecision::class);

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/auth/login', $login)->assertOk()->assertJsonPath('user.role', 'membre')->assertJsonPath('user.has_member', true);
    }

    public function test_link_to_existing_member_keeps_history(): void
    {
        $admin = User::factory()->create();
        $member = Member::factory()->create(['phone' => '+34 612 34 56 78']);
        $this->pay($member, $admin);
        $this->postJson('/api/public/membership', $this->form())->assertCreated();

        Sanctum::actingAs($admin);
        $list = $this->getJson('/api/admin/membership-requests')->assertJsonPath('data.0.suggested_ids', [$member->id]);
        $this->postJson('/api/admin/membership-requests/'.$list->json('data.0.id').'/accept', ['member_id' => $member->id])->assertOk();
        $this->assertSame(1, Member::count());

        Sanctum::actingAs(User::where('role', 'membre')->first());
        $this->getJson('/api/member')->assertOk()->assertJsonPath('totals.all', 5000)->assertJsonPath('member.status', 'a_jour');
    }

    public function test_member_sees_only_own_data_and_no_admin_page(): void
    {
        $admin = User::factory()->create();
        [$mine, $other] = Member::factory()->count(2)->create(['notes' => 'note interne']);
        $a = $this->pay($mine, $admin);
        $b = $this->pay($other, $admin);
        $user = User::factory()->create(['role' => 'membre']);
        $user->forceFill(['member_id' => $mine->id])->save();

        Sanctum::actingAs($user);
        $res = $this->getJson('/api/member')->assertOk()->assertJsonCount(1, 'contributions');
        $this->assertStringNotContainsString('note interne', $res->getContent());
        $this->get("/api/member/contributions/{$a->id}/receipt")->assertOk()->assertHeader('content-type', 'application/pdf');
        $this->getJson("/api/member/contributions/{$b->id}/receipt")->assertNotFound();

        foreach (['dashboard', 'members', "members/{$other->id}", 'contributions', 'export', 'reminders', 'posts', 'messages', 'users', 'settings', 'audit', 'membership-requests'] as $path) {
            $this->getJson("/api/admin/$path")->assertForbidden();
        }
        $this->getJson("/api/admin/contributions/{$a->id}/receipt")->assertForbidden();
    }

    public function test_only_admin_decides_and_staff_without_card_has_no_member_space(): void
    {
        $this->postJson('/api/public/membership', $this->form())->assertCreated();
        $id = MembershipRequest::first()->id;
        $this->postJson("/api/admin/membership-requests/$id/accept")->assertUnauthorized();
        foreach (['tresorier', 'editeur'] as $role) {
            Sanctum::actingAs(User::factory()->create(['role' => $role]));
            $this->postJson("/api/admin/membership-requests/$id/accept")->assertForbidden();
            $this->getJson('/api/member')->assertForbidden();
        }
    }

    public function test_refusal_and_new_request(): void
    {
        Notification::fake();
        $this->postJson('/api/public/membership', $this->form());
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/admin/membership-requests/'.MembershipRequest::first()->id.'/refuse', ['decision_note' => 'Dossier incomplet'])->assertOk();
        $this->assertSame(1, User::count());
        $this->postJson('/api/public/membership', $this->form())->assertCreated();
        $this->assertSame(1, MembershipRequest::where('status', 'en_attente')->count());
    }

    public function test_form_checks_and_silent_duplicates(): void
    {
        $this->postJson('/api/public/membership', [])->assertJsonValidationErrors(['first_name', 'email', 'phone', 'password', 'consent']);
        $this->postJson('/api/public/membership', $this->form(['phone' => 'abc']))->assertJsonValidationErrors('phone');
        User::factory()->create(['email' => 'awa@exemple.test']);
        $this->postJson('/api/public/membership', $this->form(['role' => 'admin']))->assertCreated()->assertExactJson(['ok' => true]);
        $this->assertSame(0, MembershipRequest::count());
    }

    public function test_deleting_member_removes_online_account(): void
    {
        $m = Member::factory()->create();
        $u = User::factory()->create(['role' => 'membre']);
        $u->forceFill(['member_id' => $m->id])->save();
        Sanctum::actingAs(User::factory()->create());
        $this->deleteJson("/api/admin/members/{$m->id}")->assertNoContent();
        $this->assertNull(User::find($u->id));
    }
}
