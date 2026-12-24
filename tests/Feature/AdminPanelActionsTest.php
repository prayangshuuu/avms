<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Filament\Resources\UserResource;
use App\Filament\Resources\UserResource\Pages\ListUsers;
use App\Filament\Resources\WebhookDeliveryResource;
use App\Filament\Widgets\AdminStatsOverview;
use App\Models\User;
use App\Models\WebhookDelivery;
use App\Services\TotpService;
use Filament\Actions\Testing\TestAction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Livewire\Livewire;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class AdminPanelActionsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => UserRole::Admin->value]);
        $totp = app(TotpService::class);
        $totp->confirmEnrollment($this->admin, (new Google2FA)->getCurrentOtp($totp->beginEnrollment($this->admin)['secret']));
        $this->actingAs($this->admin->fresh());

        // Livewire's test requests carry no session, unlike real ones.
        $this->app->rebinding('request', fn ($app, Request $request) => $request->setLaravelSession($app['session.store']));
    }

    public function test_account_changes_need_a_reason_and_are_audited(): void
    {
        $user = User::factory()->create();
        $revision = (int) $user->auth_revision;
        Livewire::test(ListUsers::class)
            ->callAction(TestAction::make('suspend')->table($user), ['reason' => ''])
            ->assertHasActionErrors(['reason' => 'required']);
        $this->assertSame('active', $user->fresh()->status);

        Livewire::test(ListUsers::class)
            ->callAction(TestAction::make('suspend')->table($user), ['reason' => 'Abuse report'])
            ->assertHasNoActionErrors();
        $this->assertSame('suspended', $user->fresh()->status);
        $this->assertGreaterThan($revision, $user->fresh()->auth_revision);
        $this->assertDatabaseHas('audit_events', [
            'action' => 'admin.user.suspend',
            'actor_id' => $this->admin->id,
            'subject_id' => (string) $user->id,
            'reason' => 'Abuse report',
        ]);

        Livewire::test(ListUsers::class)
            ->callAction(TestAction::make('unsuspend')->table($user), ['reason' => 'Appeal'])
            ->callAction(TestAction::make('change_role')->table($user), ['role' => 'admin', 'reason' => 'Joined the team']);
        $this->assertSame('active', $user->fresh()->status);
        $this->assertSame('admin', $user->fresh()->role);
    }

    public function test_admins_cannot_suspend_or_demote_themselves(): void
    {
        Livewire::test(ListUsers::class)
            ->assertActionHidden(TestAction::make('suspend')->table($this->admin))
            ->assertActionHidden(TestAction::make('change_role')->table($this->admin));
    }

    public function test_records_written_by_the_system_are_read_only(): void
    {
        $this->assertFalse(WebhookDeliveryResource::canEdit(new WebhookDelivery) || WebhookDeliveryResource::canDelete(new WebhookDelivery));
        $this->assertFalse(UserResource::canEdit($this->admin) || UserResource::canDelete($this->admin));
        Livewire::test(AdminStatsOverview::class)->assertOk();
    }
}
