<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Contribution;
use App\Models\Member;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CotisationsTest extends TestCase
{
    use RefreshDatabase;

    private function actingRole(string $role): User
    {
        $u = User::factory()->create(['role' => $role]);
        Sanctum::actingAs($u);

        return $u;
    }

    private function pay(Member $m, array $over = [])
    {
        return $this->postJson('/api/admin/contributions', array_merge([
            'member_id' => $m->id, 'amount' => 10, 'paid_at' => now()->toDateString(),
            'period' => now()->format('Y-m'), 'method' => 'especes',
        ], $over));
    }

    public function test_login_and_role_access(): void
    {
        User::factory()->create(['email' => 'e@x.test', 'password' => 'secret123', 'role' => 'editeur']);

        $this->postJson('/api/auth/login', ['email' => 'e@x.test', 'password' => 'mauvais'])->assertStatus(422);
        $token = $this->postJson('/api/auth/login', ['email' => 'E@x.test', 'password' => 'secret123'])
            ->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/admin/members')->assertForbidden();
        $this->withToken($token)->getJson('/api/admin/posts')->assertOk();
        $this->withToken($token)->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_guest_cannot_reach_admin(): void
    {
        $this->getJson('/api/admin/members')->assertUnauthorized();
        $this->getJson('/api/admin/contributions')->assertUnauthorized();
    }

    public function test_payment_history_and_totals(): void
    {
        $this->actingRole('tresorier');
        $m = Member::factory()->create();

        $this->pay($m, ['paid_at' => '2026-09-04', 'period' => '2026-09', 'method' => 'virement'])->assertCreated();
        $this->pay($m, ['paid_at' => '2026-10-02', 'period' => '2026-10'])->assertCreated();
        $r = $this->pay($m, ['paid_at' => '2026-11-03', 'period' => '2026-11', 'amount' => 12.5])->assertCreated();
        $this->assertMatchesRegularExpression('/^DTT-2026-\d{5}$/', $r->json('receipt_number'));

        $show = $this->getJson("/api/admin/members/{$m->id}")->assertOk();
        $this->assertSame(32.5, (float) $show->json('totals.all'));
        $this->assertSame(['2026-11-03', '2026-10-02', '2026-09-04'], array_column($show->json('contributions'), 'paid_at'));
        $this->assertSame(3, AuditLog::where('action', 'paiement')->count());
    }

    public function test_status_up_to_date_and_late(): void
    {
        $this->actingRole('admin');
        Setting::put(['monthly_fee' => '10']);
        $ok = Member::factory()->create();
        $late = Member::factory()->create();
        $partial = Member::factory()->create();
        $inactive = Member::factory()->create(['active' => false]);
        $this->pay($ok);
        $this->pay($partial, ['amount' => 5]);

        $list = collect($this->getJson('/api/admin/members')->json('data'))->keyBy('id');
        $this->assertSame('a_jour', $list[$ok->id]['status']);
        $this->assertSame('en_retard', $list[$late->id]['status']);
        $this->assertSame('en_retard', $list[$partial->id]['status']);
        $this->assertSame('inactif', $list[$inactive->id]['status']);

        $this->assertCount(2, $this->getJson('/api/admin/members?status=en_retard')->json('data'));
    }

    public function test_correction_requires_reason_and_is_traced(): void
    {
        $this->actingRole('tresorier');
        $m = Member::factory()->create();
        $id = $this->pay($m)->json('id');

        $this->putJson("/api/admin/contributions/$id", ['amount' => 15])->assertStatus(422);
        $this->putJson("/api/admin/contributions/$id", ['amount' => 15, 'reason' => 'Erreur de saisie'])->assertOk();

        $log = AuditLog::where('action', 'correction')->firstOrFail();
        $this->assertEquals(10, $log->changes['avant']['amount']);
        $this->assertEquals(15, $log->changes['après']['amount']);
        $this->assertSame('Erreur de saisie', $log->changes['motif']);
    }

    public function test_payment_is_never_deleted_only_cancelled(): void
    {
        $this->actingRole('admin');
        $m = Member::factory()->create();
        $id = $this->pay($m)->json('id');

        $this->deleteJson("/api/admin/contributions/$id")->assertStatus(405);
        $this->assertFalse(Contribution::find($id)->delete());
        $this->assertDatabaseHas('contributions', ['id' => $id]);

        $this->postJson("/api/admin/contributions/$id/cancel", ['reason' => 'Doublon'])->assertOk();
        $this->assertDatabaseHas('contributions', ['id' => $id, 'cancel_reason' => 'Doublon']);
        $this->assertSame(0.0, (float) $this->getJson("/api/admin/members/{$m->id}")->json('totals.all'));
        $this->putJson("/api/admin/contributions/$id", ['amount' => 5, 'reason' => 'x x x'])->assertStatus(422);

        // Un membre avec des versements ne peut pas être supprimé.
        $this->deleteJson("/api/admin/members/{$m->id}")->assertStatus(422);
    }

    public function test_receipt_and_export_are_generated(): void
    {
        $this->actingRole('tresorier');
        $m = Member::factory()->create();
        $id = $this->pay($m)->json('id');

        $pdf = $this->get("/api/admin/contributions/$id/receipt")->assertOk();
        $this->assertStringStartsWith('%PDF', $pdf->getContent());

        $xlsx = $this->get('/api/admin/export')->assertOk();
        $this->assertStringContainsString('spreadsheetml', $xlsx->headers->get('content-type'));
    }

    public function test_public_api_exposes_no_member_data(): void
    {
        $this->actingRole('admin');
        $m = Member::factory()->create(['first_name' => 'Secretprenom']);
        $this->pay($m);
        Setting::put(['monthly_fee' => '10', 'site_name' => 'Daara']);
        $this->app['auth']->forgetGuards();

        foreach (['settings', 'home', 'posts', 'albums', 'videos'] as $p) {
            $body = $this->getJson("/api/public/$p")->assertOk()->getContent();
            $this->assertStringNotContainsString('Secretprenom', $body);
            $this->assertStringNotContainsString('monthly_fee', $body);
        }
    }

    public function test_drafts_are_hidden_from_public(): void
    {
        $this->actingRole('editeur');
        $this->postJson('/api/admin/posts', ['type' => 'actualite', 'title' => 'Brouillon secret'])->assertCreated();
        $this->postJson('/api/admin/posts', ['type' => 'actualite', 'title' => 'Publié', 'published_at' => now()->subMinute()])->assertCreated();
        $this->postJson('/api/admin/posts', ['type' => 'actualite', 'title' => 'Programmé', 'published_at' => now()->addDay()])->assertCreated();
        $this->app['auth']->forgetGuards();

        $titles = array_column($this->getJson('/api/public/posts')->json('data'), 'title');
        $this->assertSame(['Publié'], $titles);
    }

    public function test_contact_form_and_youtube_parsing(): void
    {
        $this->postJson('/api/public/contact', ['name' => 'A', 'message' => 'Salam'])->assertStatus(422);
        $this->postJson('/api/public/contact', ['name' => 'A', 'phone' => '600', 'message' => 'Salam'])->assertCreated();
        $this->assertDatabaseCount('contact_messages', 1);

        $this->assertSame('aqz-KE-bpKQ', \App\Models\Video::parseYoutubeId('https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3'));
        $this->assertSame('aqz-KE-bpKQ', \App\Models\Video::parseYoutubeId('https://youtu.be/aqz-KE-bpKQ'));
        $this->assertNull(\App\Models\Video::parseYoutubeId('https://example.com'));
    }
}
