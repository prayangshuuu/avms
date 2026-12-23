<?php

namespace Database\Factories;

use App\Enums\VisitorPassPurpose;
use App\Enums\VisitorPassStatus;
use App\Models\User;
use App\Models\VisitorPass;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<VisitorPass>
 */
class VisitorPassFactory extends Factory
{
    protected $model = VisitorPass::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $validFrom = now()->subMinutes(15);
        $validUntil = now()->addHours(4);

        return [
            'user_id' => User::factory(),
            'unit_number' => fake()->randomElement(['A-101', 'A-402', 'B-805', 'C-1204']),
            'visitor_name' => fake()->name(),
            'visitor_phone' => fake()->numerify('+1555#######'),
            'purpose' => VisitorPassPurpose::Guest,
            'vehicle_plate' => null,
            'notes' => null,
            'entry_code' => 'AVM-'.strtoupper(Str::random(6)),
            'pass_token' => Str::random(40),
            'status' => VisitorPassStatus::Expected,
            'valid_from' => $validFrom,
            'valid_until' => $validUntil,
        ];
    }

    public function checkedIn(?User $staff = null): static
    {
        return $this->state(fn () => [
            'status' => VisitorPassStatus::CheckedIn,
            'checked_in_at' => now()->subMinutes(20),
            'checked_in_by' => $staff?->id,
        ]);
    }

    public function checkedOut(?User $staff = null): static
    {
        return $this->state(fn () => [
            'status' => VisitorPassStatus::CheckedOut,
            'checked_in_at' => now()->subHours(2),
            'checked_out_at' => now()->subMinutes(10),
            'checked_in_by' => $staff?->id,
            'checked_out_by' => $staff?->id,
        ]);
    }

    public function cancelled(): static
    {
        return $this->state(fn () => [
            'status' => VisitorPassStatus::Cancelled,
        ]);
    }

    public function expired(): static
    {
        return $this->state(fn () => [
            'status' => VisitorPassStatus::Expected,
            'valid_from' => now()->subHours(6),
            'valid_until' => now()->subHours(1),
        ]);
    }
}
