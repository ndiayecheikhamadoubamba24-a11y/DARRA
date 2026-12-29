<?php

namespace App\Providers;

use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // 5 tentatives de connexion par minute et par adresse e-mail + IP.
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(5)
            ->by(strtolower((string) $request->input('email')).'|'.$request->ip()));

        Carbon::setLocale('fr');

        // Lien « mot de passe oublié » : il ouvre la page du site, pas celle de l'API.
        ResetPassword::createUrlUsing(function ($user, string $token) {
            $front = rtrim(explode(',', (string) config('app.frontend_url'))[0], '/');

            return $front.'/admin/nouveau-mot-de-passe?'.http_build_query(['token' => $token, 'email' => $user->email]);
        });

        ResetPassword::toMailUsing(function ($user, string $token) {
            $site = Setting::get('site_name') ?: config('app.name');
            $url = call_user_func(ResetPassword::$createUrlCallback, $user, $token);

            return (new MailMessage)
                ->subject(__('Nouveau mot de passe · :site', ['site' => $site]))
                ->greeting(__('Bonjour :name,', ['name' => $user->name]))
                ->line(__('Vous avez demandé à choisir un nouveau mot de passe pour votre compte :site.', ['site' => $site]))
                ->action(__('Choisir un nouveau mot de passe'), $url)
                ->line(__("Ce lien est valable pendant 1 heure et ne peut servir qu'une seule fois."))
                ->line(__("Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail : votre mot de passe actuel reste valable."))
                ->salutation(__("L'équipe de :site", ['site' => $site]));
        });
    }
}
