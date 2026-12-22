<?php

namespace App\Notifications;

use App\Models\MembershipRequest;
use App\Models\Setting;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Prévient la personne que sa demande d'adhésion a été acceptée ou refusée. */
class MembershipDecision extends Notification
{
    public function __construct(public MembershipRequest $request) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $site = Setting::get('site_name') ?: config('app.name');
        $mail = (new MailMessage)->greeting("Assalamou alaykoum {$this->request->first_name},")->salutation("L'équipe de {$site}");

        if ($this->request->status === MembershipRequest::ACCEPTED) {
            return $mail->subject("Bienvenue au {$site}")
                ->line("Votre demande d'adhésion au {$site} a été acceptée.")
                ->line("Vous pouvez vous connecter avec votre adresse e-mail et le mot de passe choisi lors de votre demande, pour suivre vos cotisations et télécharger vos reçus.")
                ->action('Me connecter', self::loginUrl());
        }

        $mail->subject("Votre demande d'adhésion · {$site}")
            ->line("Votre demande d'adhésion au {$site} n'a pas été retenue pour le moment.");
        if ($this->request->decision_note) {
            $mail->line($this->request->decision_note);
        }

        return $mail->line('Pour toute question, vous pouvez nous écrire depuis la page Contact du site.');
    }

    public static function loginUrl(): string
    {
        return rtrim(explode(',', (string) config('app.frontend_url'))[0], '/').'/connexion';
    }
}
