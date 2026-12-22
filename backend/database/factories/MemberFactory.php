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
            'phone' => '+22177'.fake()->numerify('#######'),
            'address' => fake()->city(),
            'joined_at' => now()->subYear()->startOfMonth(),
            'active' => true,
        ];
    }
}
