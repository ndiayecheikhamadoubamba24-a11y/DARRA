<?php

namespace Tests\Feature;

use App\Models\Contribution;
use App\Models\Member;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountDeletionTest extends TestCase
{
    use RefreshDatabase;

    public function test_deleted_account_is_gone_and_email_can_be_reused(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $treasurer = User::factory()->create(['role' => 'tresorier', 'name' => 'Awa Trésorière', 'email' => 'awa@exemple.sn']);
        $member = Member::factory()->create();
        $c = Contribution::create(['member_id' => $member->id, 'amount' => 5000, 'paid_at' => now()->toDateString(),
            'period' => now()->format('Y-m'), 'method' => 'especes', 'recorded_by' => $treasurer->id]);
        $token = $treasurer->createToken('t')->plainTextToken;

        Sanctum::actingAs($admin);
        $this->deleteJson("/api/admin/users/{$treasurer->id}")->assertNoContent();

        $this->assertDatabaseMissing('users', ['email' => 'awa@exemple.sn']);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Le paiement reste, avec le nom de la personne qui l'a saisi
        $fresh = Contribution::with('recorder')->find($c->id);
        $this->assertNull($fresh->recorded_by);
        $this->assertSame('Awa Trésorière', $fresh->recorder->name);

        // L'ancien jeton ne fonctionne plus
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me', ['Authorization' => "Bearer $token"])->assertUnauthorized();

        // La même adresse peut servir à un nouveau compte
        Sanctum::actingAs($admin);
        $this->postJson('/api/admin/users', ['name' => 'Awa', 'email' => 'awa@exemple.sn', 'role' => 'editeur', 'password' => 'MotDePasse-2026'])
            ->assertCreated();
    }

    public function test_cannot_delete_own_account(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);
        $this->deleteJson("/api/admin/users/{$admin->id}")->assertStatus(422);

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_only_admin_can_delete_accounts(): void
    {
        $target = User::factory()->create(['role' => 'editeur']);
        Sanctum::actingAs(User::factory()->create(['role' => 'tresorier']));
        $this->deleteJson("/api/admin/users/{$target->id}")->assertForbidden();
    }
}
