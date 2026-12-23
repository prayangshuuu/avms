<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\VisitorPass;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VisitorPassApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_resident_can_create_list_show_and_cancel_own_pass(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);

        $createResponse = $this->actingAs($resident)->postJson('/api/v1/visitor-passes', [
            'unit_number' => 'B-1204',
            'visitor_name' => 'Alex Rivera',
            'purpose' => 'guest',
            'valid_from' => now()->toIso8601String(),
            'valid_until' => now()->addHours(4)->toIso8601String(),
        ]);

        $createResponse->assertStatus(201)
            ->assertJsonPath('data.visitor_name', 'Alex Rivera')
            ->assertJsonPath('data.unit_number', 'B-1204')
            ->assertJsonPath('data.status', 'expected');

        $passId = $createResponse->json('data.id');

        $this->actingAs($resident)
            ->getJson('/api/v1/visitor-passes')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($resident)
            ->postJson("/api/v1/visitor-passes/{$passId}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');
    }

    public function test_resident_cannot_view_or_cancel_another_residents_pass(): void
    {
        $owner = User::factory()->create(['role' => UserRole::User->value]);
        $other = User::factory()->create(['role' => UserRole::User->value]);
        $pass = VisitorPass::factory()->for($owner, 'resident')->create();

        $this->actingAs($other)
            ->getJson("/api/v1/visitor-passes/{$pass->id}")
            ->assertStatus(403);

        $this->actingAs($other)
            ->postJson("/api/v1/visitor-passes/{$pass->id}/cancel")
            ->assertStatus(403);
    }

    public function test_non_admin_cannot_access_gate_endpoints(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);
        $pass = VisitorPass::factory()->for($resident, 'resident')->create();

        $this->actingAs($resident)
            ->getJson('/api/v1/admin/gate/passes')
            ->assertStatus(403);

        $this->actingAs($resident)
            ->postJson('/api/v1/admin/gate/lookup', ['entry_code' => $pass->entry_code])
            ->assertStatus(403);

        $this->actingAs($resident)
            ->postJson("/api/v1/admin/gate/passes/{$pass->id}/check-in")
            ->assertStatus(403);
    }

    public function test_admin_can_lookup_check_in_and_check_out_pass(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);
        $admin = User::factory()->create(['role' => UserRole::Admin->value]);
        $pass = VisitorPass::factory()->for($resident, 'resident')->create();

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/gate/lookup', ['entry_code' => $pass->entry_code])
            ->assertOk()
            ->assertJsonPath('data.id', $pass->id);

        $this->actingAs($admin)
            ->postJson("/api/v1/admin/gate/passes/{$pass->id}/check-in")
            ->assertOk()
            ->assertJsonPath('data.status', 'checked_in');

        $this->actingAs($admin)
            ->postJson("/api/v1/admin/gate/passes/{$pass->id}/check-out")
            ->assertOk()
            ->assertJsonPath('data.status', 'checked_out');
    }

    public function test_admin_check_in_rejects_expired_pass(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin->value]);
        $expired = VisitorPass::factory()->expired()->create();

        $this->actingAs($admin)
            ->postJson("/api/v1/admin/gate/passes/{$expired->id}/check-in")
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'pass_expired');
    }
}
