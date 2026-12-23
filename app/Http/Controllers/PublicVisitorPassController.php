<?php

namespace App\Http\Controllers;

use App\Models\VisitorPass;
use Inertia\Inertia;
use Inertia\Response;

class PublicVisitorPassController extends Controller
{
    public function show(string $token): Response
    {
        $pass = VisitorPass::query()
            ->where('pass_token', $token)
            ->firstOrFail();

        return Inertia::render('passes/show', [
            'pass' => [
                'visitor_name' => $pass->visitor_name,
                'unit_number' => $pass->unit_number,
                'purpose' => $pass->purpose->value,
                'vehicle_plate' => $pass->vehicle_plate,
                'entry_code' => $pass->entry_code,
                'pass_token' => $pass->pass_token,
                'status' => $pass->effectiveStatus()->value,
                'valid_from' => $pass->valid_from->toIso8601String(),
                'valid_until' => $pass->valid_until->toIso8601String(),
                'checked_in_at' => $pass->checked_in_at?->toIso8601String(),
                'checked_out_at' => $pass->checked_out_at?->toIso8601String(),
            ],
        ]);
    }
}
