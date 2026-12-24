<?php

namespace App\Filament\Widgets;

use App\Enums\VisitorPassStatus;
use App\Models\User;
use App\Models\VisitorPass;
use App\Models\WebhookDelivery;
use Filament\Support\Icons\Heroicon;
use Filament\Widgets\StatsOverviewWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;

class AdminStatsOverview extends StatsOverviewWidget
{
    protected function getStats(): array
    {
        return [
            Stat::make('Total Users', (string) User::query()->count())
                ->description('Registered accounts')
                ->descriptionIcon(Heroicon::OutlinedUsers)
                ->color('primary'),
            Stat::make('Expected Visitors', (string) VisitorPass::query()->where('status', VisitorPassStatus::Expected->value)->count())
                ->description('Awaiting check-in')
                ->descriptionIcon(Heroicon::OutlinedQrCode)
                ->color('warning'),
            Stat::make('Checked In Now', (string) VisitorPass::query()->where('status', VisitorPassStatus::CheckedIn->value)->count())
                ->description('Currently on site')
                ->descriptionIcon(Heroicon::OutlinedShieldCheck)
                ->color('success'),
            Stat::make('Webhook Deliveries', (string) WebhookDelivery::query()->count())
                ->description('Dispatched events')
                ->descriptionIcon(Heroicon::OutlinedPaperAirplane)
                ->color('info'),
        ];
    }
}
