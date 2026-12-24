<?php

namespace Tests\Feature;

use App\Contracts\MalwareScanner;
use App\Models\Upload;
use App\Models\User;
use App\Models\WebhookDelivery;
use App\Models\WebhookDeliveryAttempt;
use App\Models\WebhookEndpoint;
use App\Services\UploadService;
use App\Services\WebhookService;
use App\Support\Net\HostResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Tests\TestCase;

class FailureRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_webhook_connects_only_to_the_address_that_was_validated(): void
    {
        $user = User::factory()->create();
        $endpoint = $this->endpoint($user);
        $delivery = $this->delivery($endpoint, ['status' => 'pending']);

        // A rebinding DNS server answers with a public address first and a private one afterwards.
        $this->mock(HostResolver::class)->shouldReceive('resolve')->once()->andReturn(['93.184.216.34'], ['127.0.0.1']);
        $curl = null;
        Http::fake(function ($request, array $options) use (&$curl) {
            $curl = $options['curl'] ?? null;

            return Http::response('ok');
        });

        app(WebhookService::class)->deliver($delivery);

        $this->assertSame('succeeded', $delivery->fresh()->status);
        $this->assertSame([CURLOPT_RESOLVE => ['hooks.example.com:443:93.184.216.34']], $curl);
    }

    public function test_webhook_to_private_address_is_never_sent(): void
    {
        Queue::fake();
        Http::fake();
        $delivery = $this->delivery($this->endpoint(User::factory()->create()), ['status' => 'pending']);
        $this->mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['169.254.169.254']);

        app(WebhookService::class)->deliver($delivery);

        Http::assertNothingSent();
        $this->assertSame('destination_rejected', WebhookDeliveryAttempt::query()->sole()->error_message);
    }

    public function test_unsafe_webhook_urls_are_rejected(): void
    {
        foreach ([
            'https://user:pass@example.com/hook',
            'https://example.com/hook#fragment',
            'https://localhost./hook',
            'https://[::ffff:10.0.0.1]/hook',
            'https://[64:ff9b::a00:1]/hook',
            'https://[::1]/hook',
            'https://100.64.0.1/hook',
            'https://169.254.169.254/latest',
        ] as $url) {
            try {
                app(WebhookService::class)->validateDestinationUrl($url);
                $this->fail("{$url} should have been rejected.");
            } catch (ValidationException) {
                $this->addToAssertionCount(1);
            }
        }
    }

    public function test_rotated_secret_and_remote_response_body_are_not_retained(): void
    {
        Queue::fake();
        Http::fake(['*' => Http::response('remote internal details', 500)]);
        $user = User::factory()->create();
        $endpoint = $this->endpoint($user);

        app(WebhookService::class)->rotateSecret($user, $endpoint);
        $this->assertNull($endpoint->fresh()->previous_secret_ciphertext);

        app(WebhookService::class)->deliver($this->delivery($endpoint, ['status' => 'pending']));
        $this->assertSame('HTTP 500', WebhookDeliveryAttempt::query()->sole()->error_message);
    }

    public function test_malware_is_quarantined_and_scanner_outage_keeps_upload_pending(): void
    {
        Storage::fake('local');
        config(['avms.malware_scan.driver' => 'clamav']);
        $user = User::factory()->create();
        $uploads = app(UploadService::class);

        $scanner = $this->mock(MalwareScanner::class);
        $scanner->shouldReceive('isClean')->times(3)->andReturnUsing(
            fn (): bool => true,
            fn (): bool => false,
            fn (): bool => throw new RuntimeException('unreachable'),
        );

        $this->assertSame('ready', $uploads->scanPendingUpload($this->upload($user))->status);
        $this->assertSame('quarantined', $uploads->scanPendingUpload($this->upload($user))->status);

        $pending = $this->upload($user);
        try {
            $uploads->scanPendingUpload($pending);
            $this->fail('A scanner outage must surface so the job is retried.');
        } catch (RuntimeException) {
            $this->assertSame('pending', $pending->fresh()->status);
        }
    }

    private function endpoint(User $user): WebhookEndpoint
    {
        return app(WebhookService::class)->createEndpoint($user, 'https://hooks.example.com/hook', ['ticket.created'])['endpoint'];
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function delivery(WebhookEndpoint $endpoint, array $attributes): WebhookDelivery
    {
        return WebhookDelivery::query()->create([
            'delivery_uuid' => (string) Str::uuid(),
            'endpoint_id' => $endpoint->id,
            'user_id' => $endpoint->user_id,
            'event' => 'ticket.created',
            'payload' => ['test' => true],
            'attempt_count' => 0,
            ...$attributes,
        ]);
    }

    private function upload(User $user): Upload
    {
        $key = 'uploads/test/'.Str::ulid();
        Storage::disk('local')->put($key, 'plain text');

        return Upload::query()->create([
            'owner_id' => $user->id,
            'purpose' => 'ticket',
            'disk' => 'local',
            'object_key' => $key,
            'file_name' => 'note.txt',
            'detected_mime' => 'text/plain',
            'byte_size' => 10,
            'sha256' => hash('sha256', 'plain text'),
            'status' => 'pending',
            'expires_at' => now()->addHour(),
        ]);
    }
}
