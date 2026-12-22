<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgotten_password_full_flow(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'tresorier@daara.test', 'password' => 'ancien-mdp-123']);
        $old = $user->createToken('admin')->plainTextToken;

        $this->postJson('/api/auth/forgot-password', ['email' => 'Tresorier@Daara.test'])->assertOk();

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $n) use ($user, &$token) {
            $token = $n->token;
            $mail = $n->toMail($user);
            $this->assertStringContainsString('/admin/nouveau-mot-de-passe?token=', $mail->actionUrl);
            $this->assertStringStartsWith(config('app.frontend_url'), $mail->actionUrl);
            $this->assertStringContainsString('Nouveau mot de passe', $mail->subject);

            return true;
        });

        $this->postJson('/api/auth/reset-password', ['token' => $token, 'email' => $user->email,
            'password' => 'court', 'password_confirmation' => 'court'])->assertJsonValidationErrors('password');

        $this->postJson('/api/auth/reset-password', ['token' => $token, 'email' => $user->email,
            'password' => 'nouveau-mdp-456', 'password_confirmation' => 'nouveau-mdp-456'])->assertOk();

        $this->assertTrue(Hash::check('nouveau-mdp-456', $user->fresh()->password));
        $this->assertSame(0, $user->tokens()->count(), 'les anciennes connexions sont fermées');
        $this->assertDatabaseHas('audit_logs', ['action' => 'reinitialisation_mot_de_passe', 'user_id' => $user->id]);

        // Le lien ne sert qu'une fois.
        $this->postJson('/api/auth/reset-password', ['token' => $token, 'email' => $user->email,
            'password' => 'encore-un-789', 'password_confirmation' => 'encore-un-789'])->assertJsonValidationErrors('email');

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'nouveau-mdp-456'])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($old)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_same_answer_for_unknown_or_disabled_accounts(): void
    {
        Notification::fake();
        $disabled = User::factory()->create(['email' => 'ancien@daara.test', 'active' => false]);

        $a = $this->postJson('/api/auth/forgot-password', ['email' => 'inconnu@daara.test'])->assertOk()->json('message');
        $b = $this->postJson('/api/auth/forgot-password', ['email' => 'ancien@daara.test'])->assertOk()->json('message');

        $this->assertSame($a, $b);
        Notification::assertNothingSent();
        $this->postJson('/api/auth/reset-password', ['token' => 'faux', 'email' => $disabled->email,
            'password' => 'nouveau-mdp-456', 'password_confirmation' => 'nouveau-mdp-456'])->assertJsonValidationErrors('email');
    }
}
