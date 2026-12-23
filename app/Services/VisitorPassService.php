<?php

namespace App\Services;

use App\Enums\VisitorPassPurpose;
use App\Enums\VisitorPassStatus;
use App\Models\User;
use App\Models\VisitorPass;
use App\Support\Api\ApiException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class VisitorPassService
{
    private const ENTRY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public function __construct(private readonly AuditService $audit) {}

    /**
     * Create a visitor pass for a resident with a unique entry code and share token.
     *
     * @param  array{
     *   unit_number: string,
     *   visitor_name: string,
     *   visitor_phone?: ?string,
     *   purpose: string|VisitorPassPurpose,
     *   vehicle_plate?: ?string,
     *   notes?: ?string,
     *   valid_from: \DateTimeInterface|string,
     *   valid_until: \DateTimeInterface|string,
     * }  $data
     */
    public function createForUser(User $resident, array $data): VisitorPass
    {
        return DB::transaction(function () use ($resident, $data): VisitorPass {
            $pass = VisitorPass::query()->create([
                'user_id' => $resident->id,
                'unit_number' => trim($data['unit_number']),
                'visitor_name' => trim($data['visitor_name']),
                'visitor_phone' => isset($data['visitor_phone']) && trim((string) $data['visitor_phone']) !== ''
                    ? trim((string) $data['visitor_phone'])
                    : null,
                'purpose' => $data['purpose'] instanceof VisitorPassPurpose
                    ? $data['purpose']
                    : VisitorPassPurpose::from($data['purpose']),
                'vehicle_plate' => isset($data['vehicle_plate']) && trim((string) $data['vehicle_plate']) !== ''
                    ? strtoupper(trim((string) $data['vehicle_plate']))
                    : null,
                'notes' => isset($data['notes']) && trim((string) $data['notes']) !== ''
                    ? trim((string) $data['notes'])
                    : null,
                'entry_code' => $this->generateUniqueEntryCode(),
                'pass_token' => $this->generateUniquePassToken(),
                'status' => VisitorPassStatus::Expected,
                'valid_from' => $data['valid_from'],
                'valid_until' => $data['valid_until'],
            ]);

            $this->audit->record(
                action: 'visitor_pass.created',
                actor: $resident,
                subjectType: VisitorPass::class,
                subjectId: (string) $pass->id,
                metadata: [
                    'unit_number' => $pass->unit_number,
                    'purpose' => $pass->purpose->value,
                    'entry_code' => $pass->entry_code,
                ],
            );

            return $pass;
        });
    }

    public function cancel(User $actor, VisitorPass $pass): VisitorPass
    {
        return DB::transaction(function () use ($actor, $pass): VisitorPass {
            $locked = VisitorPass::query()->lockForUpdate()->findOrFail($pass->id);

            if ($locked->status !== VisitorPassStatus::Expected) {
                throw new ApiException(
                    422,
                    'invalid_pass_state',
                    'Only expected visitor passes can be cancelled.',
                );
            }

            $locked->update([
                'status' => VisitorPassStatus::Cancelled,
            ]);

            $this->audit->record(
                action: 'visitor_pass.cancelled',
                actor: $actor,
                subjectType: VisitorPass::class,
                subjectId: (string) $locked->id,
                metadata: ['entry_code' => $locked->entry_code],
            );

            return $locked->fresh() ?? $locked;
        });
    }

    public function checkIn(User $staff, VisitorPass $pass): VisitorPass
    {
        return DB::transaction(function () use ($staff, $pass): VisitorPass {
            $locked = VisitorPass::query()->lockForUpdate()->findOrFail($pass->id);

            if ($locked->status !== VisitorPassStatus::Expected) {
                throw new ApiException(
                    422,
                    'invalid_pass_state',
                    "Pass {$locked->entry_code} cannot be checked in (status: {$locked->status->value}).",
                );
            }

            if ($locked->valid_until->isPast()) {
                $locked->update(['status' => VisitorPassStatus::Expired]);

                throw new ApiException(
                    422,
                    'pass_expired',
                    "Pass {$locked->entry_code} has expired.",
                );
            }

            $locked->update([
                'status' => VisitorPassStatus::CheckedIn,
                'checked_in_at' => now(),
                'checked_in_by' => $staff->id,
            ]);

            $this->audit->record(
                action: 'visitor_pass.checked_in',
                actor: $staff,
                subjectType: VisitorPass::class,
                subjectId: (string) $locked->id,
                metadata: [
                    'entry_code' => $locked->entry_code,
                    'unit_number' => $locked->unit_number,
                ],
            );

            return $locked->fresh() ?? $locked;
        });
    }

    public function checkOut(User $staff, VisitorPass $pass): VisitorPass
    {
        return DB::transaction(function () use ($staff, $pass): VisitorPass {
            $locked = VisitorPass::query()->lockForUpdate()->findOrFail($pass->id);

            if ($locked->status !== VisitorPassStatus::CheckedIn) {
                throw new ApiException(
                    422,
                    'invalid_pass_state',
                    "Pass {$locked->entry_code} must be checked in before check-out.",
                );
            }

            $locked->update([
                'status' => VisitorPassStatus::CheckedOut,
                'checked_out_at' => now(),
                'checked_out_by' => $staff->id,
            ]);

            $this->audit->record(
                action: 'visitor_pass.checked_out',
                actor: $staff,
                subjectType: VisitorPass::class,
                subjectId: (string) $locked->id,
                metadata: [
                    'entry_code' => $locked->entry_code,
                    'unit_number' => $locked->unit_number,
                ],
            );

            return $locked->fresh() ?? $locked;
        });
    }

    private function generateUniqueEntryCode(): string
    {
        $alphabetLength = strlen(self::ENTRY_CODE_ALPHABET);

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $suffix = '';
            for ($i = 0; $i < 6; $i++) {
                $suffix .= self::ENTRY_CODE_ALPHABET[random_int(0, $alphabetLength - 1)];
            }
            $code = "AVM-{$suffix}";

            if (! VisitorPass::query()->where('entry_code', $code)->exists()) {
                return $code;
            }
        }

        return 'AVM-'.strtoupper(Str::random(6));
    }

    private function generateUniquePassToken(): string
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $token = Str::random(48);
            if (! VisitorPass::query()->where('pass_token', $token)->exists()) {
                return $token;
            }
        }

        return Str::random(64);
    }
}
