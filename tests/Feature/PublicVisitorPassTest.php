<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VisitorPass;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PublicVisitorPassTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_pass_renders_without_authentication_and_omits_resident_email(): void
    {
        $resident = User::factory()->create(['email' => 'secret-resident@avms.local']);
        $pass = VisitorPass::factory()->for($resident, 'resident')->create([
            'visitor_name' => 'Jordan Lee',
            'unit_number' => 'C-901',
        ]);

        $response = $this->get("/passes/{$pass->pass_token}");

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('passes/show')
                ->where('pass.visitor_name', 'Jordan Lee')
                ->where('pass.unit_number', 'C-901')
                ->where('pass.entry_code', $pass->entry_code)
                ->missing('pass.user_id')
                ->missing('pass.visitor_phone')
            );

        $this->assertStringNotContainsString('secret-resident@avms.local', $response->getContent());
    }

    public function test_unknown_pass_token_returns_404(): void
    {
        $this->get('/passes/nonexistenttoken1234567890')
            ->assertNotFound();
    }

    public function test_expired_and_checked_out_passes_report_effective_status(): void
    {
        $expired = VisitorPass::factory()->expired()->create();
        $checkedOut = VisitorPass::factory()->checkedOut()->create();

        $this->get("/passes/{$expired->pass_token}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('pass.status', 'expired'));

        $this->get("/passes/{$checkedOut->pass_token}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('pass.status', 'checked_out'));
    }
}
