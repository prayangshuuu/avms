<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Enums\VisitorPassPurpose;
use App\Enums\VisitorPassStatus;
use App\Models\User;
use App\Models\VisitorPass;
use App\Services\VisitorPassService;
use App\Support\Api\ApiException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VisitorPassServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_resident_can_create_and_cancel_visitor_pass(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);
        $service = app(VisitorPassService::class);

        $pass = $service->createForUser($resident, [
            'unit_number' => 'A-402',
            'visitor_name' => 'Jordan Lee',
            'visitor_phone' => '+15550102030',
            'purpose' => VisitorPassPurpose::Guest,
            'vehicle_plate' => 'abc-123',
            'valid_from' => now(),
            'valid_until' => now()->addHours(3),
        ]);

        $this->assertSame(VisitorPassStatus::Expected, $pass->status);
        $this->assertStringStartsWith('AVM-', $pass->entry_code);
        $this->assertSame(10, strlen($pass->entry_code));
        $this->assertSame('ABC-123', $pass->vehicle_plate);
        $this->assertGreaterThanOrEqual(40, strlen($pass->pass_token));

        $cancelled = $service->cancel($resident, $pass);
        $this->assertSame(VisitorPassStatus::Cancelled, $cancelled->status);
    }

    public function test_policy_denies_other_resident_from_viewing_or_cancelling(): void
    {
        $owner = User::factory()->create(['role' => UserRole::User->value]);
        $other = User::factory()->create(['role' => UserRole::User->value]);
        $admin = User::factory()->create(['role' => UserRole::Admin->value]);
        $pass = VisitorPass::factory()->for($owner, 'resident')->create();

        $this->assertTrue($owner->can('view', $pass));
        $this->assertTrue($owner->can('cancel', $pass));
        $this->assertFalse($other->can('view', $pass));
        $this->assertFalse($other->can('cancel', $pass));
        $this->assertTrue($admin->can('view', $pass));
        $this->assertTrue($admin->can('gateAction', VisitorPass::class));
        $this->assertFalse($owner->can('gateAction', VisitorPass::class));
    }

    public function test_gate_check_in_and_check_out_lifecycle(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);
        $staff = User::factory()->create(['role' => UserRole::Admin->value]);
        $service = app(VisitorPassService::class);

        $pass = VisitorPass::factory()->for($resident, 'resident')->create();

        $checkedIn = $service->checkIn($staff, $pass);
        $this->assertSame(VisitorPassStatus::CheckedIn, $checkedIn->status);
        $this->assertNotNull($checkedIn->checked_in_at);
        $this->assertSame($staff->id, $checkedIn->checked_in_by);

        $checkedOut = $service->checkOut($staff, $checkedIn);
        $this->assertSame(VisitorPassStatus::CheckedOut, $checkedOut->status);
        $this->assertNotNull($checkedOut->checked_out_at);
        $this->assertSame($staff->id, $checkedOut->checked_out_by);
        $this->assertSame($staff->id, $checkedOut->checkedOutBy?->id);
        $this->assertSame($resident->id, $checkedOut->resident?->id);
    }

    public function test_expired_pass_cannot_be_checked_in(): void
    {
        $staff = User::factory()->create(['role' => UserRole::Admin->value]);
        $pass = VisitorPass::factory()->expired()->create();
        $service = app(VisitorPassService::class);

        $this->expectException(ApiException::class);
        $this->expectExceptionMessage('expired');

        $service->checkIn($staff, $pass);
    }

    public function test_invalid_state_transitions_throw_api_exception(): void
    {
        $resident = User::factory()->create(['role' => UserRole::User->value]);
        $staff = User::factory()->create(['role' => UserRole::Admin->value]);
        $service = app(VisitorPassService::class);

        $checkedIn = VisitorPass::factory()->for($resident, 'resident')->checkedIn($staff)->create();
        $this->assertSame($staff->id, $checkedIn->checkedInBy?->id);

        try {
            $service->cancel($resident, $checkedIn);
            $this->fail('Expected ApiException when cancelling checked-in pass.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
        }

        $cancelled = VisitorPass::factory()->for($resident, 'resident')->cancelled()->create();
        try {
            $service->checkIn($staff, $cancelled);
            $this->fail('Expected ApiException when checking in cancelled pass.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
        }

        $expected = VisitorPass::factory()->for($resident, 'resident')->create();
        try {
            $service->checkOut($staff, $expected);
            $this->fail('Expected ApiException when checking out expected pass.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
        }
    }
}
