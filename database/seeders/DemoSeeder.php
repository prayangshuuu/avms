<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Enums\VisitorPassPurpose;
use App\Enums\VisitorPassStatus;
use App\Models\User;
use App\Models\VisitorPass;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    /**
     * Seed realistic demo accounts and apartment visitor passes (never in production).
     */
    public function run(): void
    {
        if (app()->isProduction()) {
            return;
        }

        $password = Hash::make((string) config('avms.demo.password', 'password'));

        $resident = User::query()->updateOrCreate(
            ['email' => (string) config('avms.demo.user_email', 'demo.user@avms.local')],
            [
                'name' => 'Maya Lin',
                'password' => $password,
                'role' => UserRole::User->value,
                'email_verified_at' => now(),
            ],
        );

        $admin = User::query()->updateOrCreate(
            ['email' => (string) config('avms.demo.admin_email', 'demo.admin@avms.local')],
            [
                'name' => 'Samir Patel',
                'password' => $password,
                'role' => UserRole::Admin->value,
                'email_verified_at' => now(),
            ],
        );

        $passes = [
            [
                'entry_code' => 'AVM-DEMO01',
                'pass_token' => 'demoPassToken01JordanLeeGuestAccess2026',
                'unit_number' => 'A-402',
                'visitor_name' => 'Jordan Lee',
                'visitor_phone' => '+15550101001',
                'purpose' => VisitorPassPurpose::Guest,
                'vehicle_plate' => 'KLM-4821',
                'notes' => 'Dinner guest arriving at main lobby',
                'status' => VisitorPassStatus::Expected,
                'valid_from' => now()->subMinutes(15),
                'valid_until' => now()->addHours(6),
                'checked_in_at' => null,
                'checked_out_at' => null,
                'checked_in_by' => null,
                'checked_out_by' => null,
            ],
            [
                'entry_code' => 'AVM-DEMO02',
                'pass_token' => 'demoPassToken02FreshMartDelivery2026',
                'unit_number' => 'A-402',
                'visitor_name' => 'FreshMart Courier',
                'visitor_phone' => null,
                'purpose' => VisitorPassPurpose::Delivery,
                'vehicle_plate' => null,
                'notes' => 'Grocery delivery — leave with concierge if away',
                'status' => VisitorPassStatus::Expected,
                'valid_from' => now()->subMinutes(10),
                'valid_until' => now()->addHours(3),
                'checked_in_at' => null,
                'checked_out_at' => null,
                'checked_in_by' => null,
                'checked_out_by' => null,
            ],
            [
                'entry_code' => 'AVM-DEMO03',
                'pass_token' => 'demoPassToken03ApexHvacService2026',
                'unit_number' => 'A-402',
                'visitor_name' => 'Elena Morales (Apex HVAC)',
                'visitor_phone' => '+15550103003',
                'purpose' => VisitorPassPurpose::Service,
                'vehicle_plate' => 'VAN-904',
                'notes' => 'Annual AC filter inspection',
                'status' => VisitorPassStatus::CheckedIn,
                'valid_from' => now()->subHours(2),
                'valid_until' => now()->addHours(4),
                'checked_in_at' => now()->subMinutes(35),
                'checked_out_at' => null,
                'checked_in_by' => $admin->id,
                'checked_out_by' => null,
            ],
            [
                'entry_code' => 'AVM-DEMO04',
                'pass_token' => 'demoPassToken04NoahKimGuestVisit2026',
                'unit_number' => 'A-402',
                'visitor_name' => 'Noah Kim',
                'visitor_phone' => null,
                'purpose' => VisitorPassPurpose::Guest,
                'vehicle_plate' => null,
                'notes' => null,
                'status' => VisitorPassStatus::CheckedOut,
                'valid_from' => now()->subHours(6),
                'valid_until' => now()->subHours(1),
                'checked_in_at' => now()->subHours(5),
                'checked_out_at' => now()->subHours(2),
                'checked_in_by' => $admin->id,
                'checked_out_by' => $admin->id,
            ],
        ];

        foreach ($passes as $data) {
            VisitorPass::query()->updateOrCreate(
                ['entry_code' => $data['entry_code']],
                array_merge($data, ['user_id' => $resident->id]),
            );
        }
    }
}
