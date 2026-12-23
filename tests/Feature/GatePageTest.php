<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GatePageTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_open_gate_check_in_page(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin->value]);

        $this->actingAs($admin)
            ->get('/gate')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('gate/index'));
    }

    public function test_resident_cannot_open_gate_check_in_page(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);

        $this->actingAs($resident)
            ->get('/gate')
            ->assertForbidden();
    }
}
