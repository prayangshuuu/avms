<?php

namespace Tests\Feature;

use App\Jobs\ScanUploadJob;
use App\Models\Upload;
use App\Models\User;
use App\Services\SudoService;
use App\Services\UploadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class BrokenFlowsRegressionTest extends TestCase
{
    use RefreshDatabase;

    public function test_pending_upload_scan_transitions_valid_file_to_ready_and_tampered_to_quarantined(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        $pngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
        Storage::disk('local')->put('uploads/test/valid.png', $pngBytes);

        $validUpload = Upload::query()->create([
            'owner_id' => $user->id,
            'purpose' => 'avatar',
            'disk' => 'local',
            'object_key' => 'uploads/test/valid.png',
            'file_name' => 'valid.png',
            'detected_mime' => 'image/png',
            'byte_size' => strlen($pngBytes),
            'sha256' => hash('sha256', $pngBytes),
            'status' => 'pending',
            'expires_at' => now()->addHour(),
        ]);

        app()->call([new ScanUploadJob($validUpload->id), 'handle']);

        $validUpload->refresh();
        $this->assertSame('ready', $validUpload->status);
        $this->assertNotNull($validUpload->scan_completed_at);

        Storage::disk('local')->put('uploads/test/tampered.png', 'not-matching-hash');
        $tamperedUpload = Upload::query()->create([
            'owner_id' => $user->id,
            'purpose' => 'avatar',
            'disk' => 'local',
            'object_key' => 'uploads/test/tampered.png',
            'file_name' => 'tampered.png',
            'detected_mime' => 'image/png',
            'byte_size' => strlen($pngBytes),
            'sha256' => hash('sha256', $pngBytes),
            'status' => 'pending',
            'expires_at' => now()->addHour(),
        ]);

        /** @var UploadService $uploads */
        $uploads = app(UploadService::class);
        $result = $uploads->scanPendingUpload($tamperedUpload);

        $this->assertSame('quarantined', $result->status);
    }

    public function test_oauth_only_user_with_null_password_does_not_throw_type_error_on_login_or_sudo(): void
    {
        $oauthUser = User::factory()->create([
            'password' => null,
            'email_verified_at' => now(),
        ]);

        $this->post('/login', [
            'email' => $oauthUser->email,
            'password' => 'any-password',
        ])->assertSessionHasErrors('email');

        $request = Request::create('/sudo', 'POST');
        $request->setLaravelSession(app('session.store'));

        $this->expectException(ValidationException::class);
        app(SudoService::class)->confirmWithPassword($request, $oauthUser, 'any-password');
    }
}
