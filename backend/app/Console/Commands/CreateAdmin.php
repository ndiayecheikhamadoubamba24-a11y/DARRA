<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

class CreateAdmin extends Command
{
    protected $signature = 'daara:admin';

    protected $description = 'Crée un compte administrateur (le mot de passe est saisi sans être affiché)';

    public function handle(): int
    {
        $data = [
            'name' => trim((string) $this->ask('Nom complet')),
            'email' => strtolower(trim((string) $this->ask('Adresse e-mail'))),
            'password' => (string) $this->secret('Mot de passe (8 caractères minimum, rien ne s\'affiche)'),
        ];
        $data['password_confirmation'] = (string) $this->secret('Le même mot de passe, encore une fois');

        $validator = Validator::make($data, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        User::create([
            'name' => $data['name'], 'email' => $data['email'],
            'password' => $data['password'], 'role' => User::ROLE_ADMIN,
        ]);
        $this->info('Compte administrateur créé. Vous pouvez vous connecter sur le site.');

        return self::SUCCESS;
    }
}
