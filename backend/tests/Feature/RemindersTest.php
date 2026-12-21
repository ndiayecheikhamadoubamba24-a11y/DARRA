<?php

namespace Tests\Feature;

use App\Models\Contribution;
use App\Models\Member;
use App\Models\Reminder;
use App\Models\Setting;
use App\Models\User;
use App\Services\WhatsApp;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RemindersTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Setting::put(['monthly_fee' => '10', 'currency' => '€', 'phone_country_code' => '34', 'site_name' => 'Daara Touba Tenerife',
            'reminder_template' => 'Salam {prenom}, cotisation de {periode} : reste {montant}.']);
        $this->user = User::factory()->create(['role' => 'tresorier']);
        Sanctum::actingAs($this->user);
    }

    private function configureApi(): void
    {
        config(['services.whatsapp.token' => 'test-token', 'services.whatsapp.phone_number_id' => '123']);
    }

    public function test_phone_normalization(): void
    {
        $this->assertSame('34612345678', WhatsApp::normalizePhone('612 34 56 78'));
        $this->assertSame('34612345678', WhatsApp::normalizePhone('+34 612 345 678'));
        $this->assertSame('34612345678', WhatsApp::normalizePhone('0034612345678'));
        $this->assertSame('221771234567', WhatsApp::normalizePhone('+221 77 123 45 67'));
        $this->assertNull(WhatsApp::normalizePhone('12'));
        $this->assertNull(WhatsApp::normalizePhone(null));
    }

    public function test_preview_lists_only_late_members_with_ready_message(): void
    {
        $late = Member::factory()->create(['first_name' => 'Awa', 'phone' => '612345678']);
        $ok = Member::factory()->create();
        $noPhone = Member::factory()->create(['phone' => null]);
        $refused = Member::factory()->create(['reminders_enabled' => false]);
        Member::factory()->create(['active' => false]);
        Contribution::create(['member_id' => $ok->id, 'amount' => 10, 'paid_at' => now(), 'period' => now()->format('Y-m'), 'method' => 'especes', 'recorded_by' => $this->user->id]);
        Contribution::create(['member_id' => $late->id, 'amount' => 4, 'paid_at' => now(), 'period' => now()->format('Y-m'), 'method' => 'especes', 'recorded_by' => $this->user->id]);

        $res = $this->getJson('/api/admin/reminders/preview')->assertOk();
        $c = collect($res->json('candidates'))->keyBy('member.id');

        $this->assertEqualsCanonicalizing([$late->id, $noPhone->id, $refused->id], $c->keys()->all());
        $this->assertTrue($c[$late->id]['can_send']);
        $this->assertStringContainsString('Awa', $c[$late->id]['message']);
        $this->assertStringContainsString('6 €', $c[$late->id]['message']); // reste dû : 10 - 4
        $this->assertStringStartsWith('https://wa.me/34612345678?text=', $c[$late->id]['link']);
        $this->assertSame('sans_numero', $c[$noPhone->id]['reason']);
        $this->assertSame('refuse', $c[$refused->id]['reason']);
        $this->assertFalse($res->json('api_configured'));
    }

    public function test_opening_a_link_is_logged(): void
    {
        $m = Member::factory()->create();
        $this->postJson('/api/admin/reminders/link', ['member_id' => $m->id, 'period' => now()->format('Y-m')])->assertCreated();
        $this->assertDatabaseHas('reminders', ['member_id' => $m->id, 'mode' => 'lien', 'status' => 'ouvert', 'sent_by' => $this->user->id]);
        $this->assertSame(1, $this->getJson('/api/admin/reminders/preview')->json('candidates.0.reminded_count'));

        $refused = Member::factory()->create(['reminders_enabled' => false]);
        $this->postJson('/api/admin/reminders/link', ['member_id' => $refused->id, 'period' => now()->format('Y-m')])->assertStatus(422);
    }

    public function test_api_send_uses_template_and_records_result(): void
    {
        $this->configureApi();
        Http::fake([
            'graph.facebook.com/*' => Http::sequence()
                ->push(['messages' => [['id' => 'wamid.OK']]])
                ->push(['error' => ['message' => 'Numéro invalide']], 400),
        ]);
        $a = Member::factory()->create(['first_name' => 'Awa', 'last_name' => 'A', 'phone' => '+34600000001']);
        $b = Member::factory()->create(['first_name' => 'Bara', 'last_name' => 'B', 'phone' => '+34600000002']);

        $res = $this->postJson('/api/admin/reminders/send', ['period' => now()->format('Y-m'), 'member_ids' => [$a->id, $b->id]])->assertOk();
        $this->assertSame(1, $res->json('sent'));
        $this->assertSame('Numéro invalide', $res->json('failed.0.error'));

        Http::assertSent(fn ($r) => $r['to'] === '34600000001'
            && $r['type'] === 'template'
            && $r['template']['components'][0]['parameters'][0]['text'] === 'Awa'
            && $r->hasHeader('Authorization', 'Bearer test-token'));
        $this->assertDatabaseHas('reminders', ['member_id' => $a->id, 'status' => 'envoye', 'provider_id' => 'wamid.OK']);
        $this->assertDatabaseHas('reminders', ['member_id' => $b->id, 'status' => 'echec']);
    }

    public function test_api_send_refused_when_not_configured(): void
    {
        $m = Member::factory()->create();
        $this->postJson('/api/admin/reminders/send', ['period' => now()->format('Y-m'), 'member_ids' => [$m->id]])->assertStatus(422);
    }

    public function test_scheduled_command_respects_day_toggle_and_sends_once(): void
    {
        $this->configureApi();
        Http::fake(['graph.facebook.com/*' => Http::response(['messages' => [['id' => 'wamid.X']]])]);
        Member::factory()->count(2)->create();

        Setting::put(['reminder_auto' => '0', 'reminder_day' => (string) now()->day]);
        $this->artisan('daara:rappels')->assertSuccessful();
        Http::assertNothingSent();

        Setting::put(['reminder_auto' => '1', 'reminder_day' => (string) (now()->day % 28 + 1)]);
        $this->artisan('daara:rappels')->assertSuccessful();
        Http::assertNothingSent();

        Setting::put(['reminder_day' => (string) now()->day]);
        $this->artisan('daara:rappels')->assertSuccessful();
        $this->artisan('daara:rappels')->assertSuccessful(); // relancée le même jour : pas de doublon
        Http::assertSentCount(2);
        $this->assertSame(2, Reminder::where('automatic', true)->count());
    }

    public function test_editor_cannot_access_reminders(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'editeur']));
        $this->getJson('/api/admin/reminders/preview')->assertForbidden();
    }
}
