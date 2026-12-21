<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class MemberFactory extends Factory
{
    public function definition(): array
    {
        return [
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'phone' => '+34'.fake()->numerify('6########'),
            'address' => fake()->city(),
            'joined_at' => now()->subYear()->startOfMonth(),
            'active' => true,
        ];
    }
}
