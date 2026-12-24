@php
    use App\Filament\Resources\AuditEventResource;
    use App\Filament\Resources\UserResource;
    use App\Filament\Resources\WebhookDeliveryResource;
    use Illuminate\Support\Number;

    $failedOnly = ['filters' => ['status' => ['value' => 'failed']]];
    $stats = [
        ['Users', $users, $newUsers ? "{$newUsers} new this week" : 'None new this week', false, 'heroicon-o-users', UserResource::getUrl()],
        ['Expected visitors', $expectedPasses, 'Awaiting gate check-in', false, 'heroicon-o-qr-code', route('gate.index')],
        ['Checked in now', $checkedInPasses, 'Currently on site', false, 'heroicon-o-shield-check', route('gate.index')],
        ['Webhooks, 24 h', $deliveries, $failedDeliveries ? "{$failedDeliveries} failed" : 'None failed', $failedDeliveries > 0, 'heroicon-o-paper-airplane', WebhookDeliveryResource::getUrl(parameters: $failedDeliveries ? $failedOnly : [])],
    ];
    $checks = [
        'database' => 'Database',
        'redis' => 'Redis',
        'pgvector' => 'Vector search',
        'mail' => 'Mail',
        'otp_verifier_key' => 'Sign-in code key',
    ];
    $label = fn (string $value): string => str($value)->replace(['_', '.'], ' ')->ucfirst()->toString();
@endphp

<x-filament-panels::page>
    <div class="vk-stats">
        @foreach ($stats as [$name, $value, $note, $alert, $icon, $url])
            <a href="{{ $url }}" class="vk-stat">
                <span class="vk-stat-label">{{ $name }} <x-filament::icon :icon="$icon" /></span>
                <span class="vk-stat-value">{{ Number::format($value) }}</span>
                <span @class(['vk-note', 'vk-alert' => $alert])>{{ $note }}</span>
            </a>
        @endforeach
    </div>

    <div class="vk-columns">
        <div class="vk-stack">
            <section class="vk-card">
                <header>
                    <h2>Visitors at the gate</h2>
                    <a href="{{ route('gate.index') }}">Open Gate Desk</a>
                </header>
                @forelse ($activePasses as $pass)
                    <a href="{{ route('gate.index') }}" class="vk-row">
                        <span class="vk-row-text">
                            <strong>{{ $pass->visitor_name }} · {{ $pass->entry_code }}</strong>
                            <small>Unit {{ $pass->unit_number }} · {{ $label($pass->purpose->value) }} · valid until {{ $pass->valid_until->diffForHumans() }}</small>
                        </span>
                        <x-filament::badge :color="$pass->status->value === 'checked_in' ? 'success' : 'warning'">{{ $label($pass->status->value) }}</x-filament::badge>
                    </a>
                @empty
                    <p class="vk-empty">No expected or checked-in visitors right now.</p>
                @endforelse
            </section>

            <section class="vk-card">
                <header>
                    <h2>Recent activity</h2>
                    <a href="{{ AuditEventResource::getUrl() }}">View audit log</a>
                </header>
                @forelse ($activity as $event)
                    <div class="vk-row">
                        <span class="vk-row-text">
                            <strong>{{ $label($event->action) }}</strong>
                            <small>{{ $event->actor?->name ?? 'System' }} · <time datetime="{{ $event->occurred_at->toIso8601String() }}">{{ $event->occurred_at->diffForHumans() }}</time></small>
                        </span>
                        <x-filament::badge :color="$event->outcome === 'success' ? 'gray' : 'danger'">{{ $label($event->outcome) }}</x-filament::badge>
                    </div>
                @empty
                    <p class="vk-empty">No activity recorded yet.</p>
                @endforelse
            </section>
        </div>

        <div class="vk-stack">
            <section class="vk-card vk-panel">
                <h2>System health</h2>
                <dl>
                    <div>
                        <dt>Failed jobs</dt>
                        <dd @class(['vk-alert' => $failedJobs > 0])>{{ Number::format($failedJobs) }}</dd>
                    </div>
                    <div>
                        <dt>Failed sign-ins, 24 h</dt>
                        <dd>{{ Number::format($failedSignIns) }}</dd>
                    </div>
                    @foreach ($checks as $key => $name)
                        <div>
                            <dt>{{ $name }}</dt>
                            <dd @class(['vk-alert' => $diagnostics[$key] !== 'Configured'])>{{ $diagnostics[$key] === 'Configured' ? 'OK' : 'Missing' }}</dd>
                        </div>
                    @endforeach
                </dl>
            </section>
        </div>
    </div>
</x-filament-panels::page>
