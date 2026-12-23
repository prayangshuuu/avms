<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\VisitorPassStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\GateLookupRequest;
use App\Http\Resources\Api\V1\VisitorPassResource;
use App\Models\User;
use App\Models\VisitorPass;
use App\Services\VisitorPassService;
use App\Support\Api\ApiException;
use App\Support\Api\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = Pagination::perPage($request);
        $query = VisitorPass::query()
            ->orderByRaw("CASE status WHEN 'checked_in' THEN 0 WHEN 'expected' THEN 1 ELSE 2 END")
            ->orderByDesc('id');

        $search = trim((string) $request->query('q', ''));
        if ($search !== '') {
            $like = '%'.strtolower($search).'%';
            $query->where(function ($sub) use ($like): void {
                $sub->whereRaw('LOWER(entry_code) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(visitor_name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(unit_number) LIKE ?', [$like]);
            });
        }

        $status = $request->query('status');
        if (is_string($status) && VisitorPassStatus::tryFrom($status) !== null) {
            $query->where('status', $status);
        }

        $paginator = $query->paginate($perPage);
        /** @var list<VisitorPass> $items */
        $items = $paginator->items();

        return response()->json([
            'data' => VisitorPassResource::collection($items),
            'meta' => Pagination::meta($paginator),
        ]);
    }

    public function lookup(GateLookupRequest $request): JsonResponse
    {
        $code = strtoupper(trim((string) $request->validated('entry_code')));

        $pass = VisitorPass::query()
            ->whereRaw('UPPER(entry_code) = ?', [$code])
            ->first();

        if ($pass === null) {
            throw new ApiException(
                404,
                'visitor_pass_not_found',
                "No visitor pass found for code {$code}.",
            );
        }

        return response()->json([
            'data' => VisitorPassResource::make($pass),
        ]);
    }

    public function checkIn(Request $request, VisitorPass $visitorPass, VisitorPassService $service): JsonResponse
    {
        /** @var User $staff */
        $staff = $request->user();
        $updated = $service->checkIn($staff, $visitorPass);

        return response()->json([
            'data' => VisitorPassResource::make($updated),
        ]);
    }

    public function checkOut(Request $request, VisitorPass $visitorPass, VisitorPassService $service): JsonResponse
    {
        /** @var User $staff */
        $staff = $request->user();
        $updated = $service->checkOut($staff, $visitorPass);

        return response()->json([
            'data' => VisitorPassResource::make($updated),
        ]);
    }
}
