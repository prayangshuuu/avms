<?php

namespace App\Http\Resources\Api\V1;

use App\Models\VisitorPass;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin VisitorPass
 */
class VisitorPassResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'unit_number' => $this->unit_number,
            'visitor_name' => $this->visitor_name,
            'visitor_phone' => $this->visitor_phone,
            'purpose' => $this->purpose->value,
            'vehicle_plate' => $this->vehicle_plate,
            'notes' => $this->notes,
            'entry_code' => $this->entry_code,
            'pass_token' => $this->pass_token,
            'share_url' => url("/passes/{$this->pass_token}"),
            'status' => $this->effectiveStatus()->value,
            'raw_status' => $this->status->value,
            'valid_from' => $this->valid_from->toIso8601String(),
            'valid_until' => $this->valid_until->toIso8601String(),
            'checked_in_at' => $this->checked_in_at?->toIso8601String(),
            'checked_out_at' => $this->checked_out_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
