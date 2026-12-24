<?php

namespace App\Filament\Pages;

use App\Enums\VisitorPassStatus;
use App\Models\AuditEvent;
use App\Models\SignInEvent;
use App\Models\User;
use App\Models\VisitorPass;
use App\Models\WebhookDelivery;
use App\Services\DiagnosticsService;
use Filament\Pages\Dashboard as BaseDashboard;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\Facades\DB;

class Dashboard extends BaseDashboard
{
    protected string $view = 'filament.dashboard';

    public function getHeading(): string
    {
        return 'Welcome back, '.auth()->user()?->name;
    }

    public function getSubheading(): string
    {
        $brand = filament()->getBrandName();

        return ($brand instanceof Htmlable ? $brand->toHtml() : $brand).' admin — what needs attention, and how the platform is doing.';
    }

    /**
     * @return array<string, mixed>
     */
    protected function getViewData(): array
    {
        $dayAgo = now()->subDay();

        return [
            'users' => User::query()->count(),
            'newUsers' => User::query()->where('created_at', '>=', now()->subWeek())->count(),
            'expectedPasses' => VisitorPass::query()->where('status', VisitorPassStatus::Expected->value)->count(),
            'checkedInPasses' => VisitorPass::query()->where('status', VisitorPassStatus::CheckedIn->value)->count(),
            'activePasses' => VisitorPass::query()
                ->whereIn('status', [VisitorPassStatus::Expected->value, VisitorPassStatus::CheckedIn->value])
                ->orderByRaw("CASE status WHEN 'checked_in' THEN 0 ELSE 1 END")
                ->orderBy('valid_from')
                ->limit(5)
                ->get(),
            'deliveries' => WebhookDelivery::query()->where('created_at', '>=', $dayAgo)->count(),
            'failedDeliveries' => WebhookDelivery::query()->where('created_at', '>=', $dayAgo)->where('status', 'failed')->count(),
            'activity' => AuditEvent::query()->with('actor:id,name')->latest('occurred_at')->latest('id')->limit(6)->get(),
            'failedJobs' => DB::table('failed_jobs')->count(),
            'failedSignIns' => SignInEvent::query()->where('occurred_at', '>=', $dayAgo)->whereIn('status', ['failed', 'locked'])->count(),
            'diagnostics' => app(DiagnosticsService::class)->bootstrapDiagnostics(),
        ];
    }
}
