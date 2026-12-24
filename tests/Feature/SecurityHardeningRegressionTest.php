<?php

namespace Tests\Feature;

use App\Models\AccountDeletion;
use App\Models\OauthIdentity;
use App\Models\SignInEvent;
use App\Models\User;
use App\Services\PrivacyService;
use App\Services\WebhookService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class SecurityHardeningRegressionTest extends TestCase
{
    use RefreshDatabase;

    public function test_webhook_egress_rejects_bracketed_ipv6_loopback_and_link_local(): void
    {
        /** @var WebhookService $webhooks */
        $webhooks = app(WebhookService::class);

        foreach (['https://[::1]/hook', 'https://[fe80::1]/hook'] as $url) {
            try {
                $webhooks->validateDestinationUrl($url);
                $this->fail("Expected ValidationException for {$url}");
            } catch (ValidationException $e) {
                $this->assertArrayHasKey('url', $e->errors());
            }
        }
    }

    public function test_sudo_endpoint_is_rate_limited(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('CorrectPass!123'),
            'email_verified_at' => now(),
        ]);

        for ($i = 0; $i < 10; $i++) {
            $this->actingAs($user)
                ->post('/sudo', ['password' => 'wrong-password'])
                ->assertSessionHasErrors('password');
        }

        $this->actingAs($user)
            ->post('/sudo', ['password' => 'wrong-password'])
            ->assertStatus(429);
    }

    public function test_sign_up_and_password_reset_are_limited_per_address(): void
    {
        foreach (['/register', '/forgot-password', '/reset-password'] as $path) {
            for ($i = 0; $i < 10; $i++) {
                $this->assertNotSame(429, $this->post($path, ['email' => "person{$i}@example.com"])->status());
            }

            $this->post($path, ['email' => 'another@example.com'])->assertStatus(429);
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->post($path, ['email' => 'x@example.com'])->assertRedirect();
            $this->withServerVariables(['REMOTE_ADDR' => '127.0.0.1']);
            $this->get('/login')->assertOk();
        }
    }

    public function test_gdpr_purge_scrubs_secondary_pii_and_allows_email_reregistration(): void
    {
        $user = User::factory()->create([
            'email' => 'reuse@example.com',
            'email_normalized' => 'reuse@example.com',
        ]);

        $signIn = SignInEvent::query()->create([
            'user_id' => $user->id,
            'method' => 'password',
            'status' => 'succeeded',
            'ip_address' => '203.0.113.10',
            'device' => 'Desktop',
            'browser' => 'TestBrowser',
            'occurred_at' => now(),
        ]);

        OauthIdentity::query()->create([
            'user_id' => $user->id,
            'provider_key' => 'google',
            'provider_subject' => 'sub-123',
            'linked_at' => now(),
        ]);

        $deletion = AccountDeletion::query()->create([
            'user_id' => $user->id,
            'status' => 'grace',
            'requested_at' => now()->subDays(15),
            'purge_after' => now()->subMinute(),
        ]);

        app(PrivacyService::class)->purge($deletion);

        $this->assertNull($signIn->fresh()->ip_address);
        $this->assertNull($signIn->fresh()->device);
        $this->assertNull($signIn->fresh()->browser);
        $this->assertDatabaseMissing('oauth_identities', ['user_id' => $user->id]);

        // Partial unique index allows re-registering the same normalized email after purge
        $newUser = User::factory()->create([
            'email' => 'reuse@example.com',
            'email_normalized' => 'reuse@example.com',
        ]);
        $this->assertNotSame($user->id, $newUser->id);
    }

    public function test_openapi_public_endpoints_have_empty_security(): void
    {
        Artisan::call('openapi:validate');
        $spec = json_decode((string) file_get_contents(storage_path('app/openapi/v1.json')), true, 512, JSON_THROW_ON_ERROR);

        $this->assertSame([], $spec['paths']['/v1/branding']['get']['security'] ?? null);
        $this->assertSame([], $spec['paths']['/v1/faq']['get']['security'] ?? null);
    }
}
