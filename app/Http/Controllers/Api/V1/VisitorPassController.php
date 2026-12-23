<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\VisitorPassStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreVisitorPassRequest;
use App\Http\Resources\Api\V1\VisitorPassResource;
use App\Models\User;
use App\Models\VisitorPass;
use App\Services\VisitorPassService;
use App\Support\Api\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class VisitorPassController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $perPage = Pagination::perPage($request);

        $query = VisitorPass::query()
            ->where('user_id', $user->id)
            ->orderByDesc('id');

        $status = $request->query('status');
        if (is_string($status) && VisitorPassStatus::tryFrom($status) !== null) {
            if ($status === VisitorPassStatus::Expired->value) {
                $query->where('status', VisitorPassStatus::Expected->value)
                    ->where('valid_until', '<', now());
            } else {
                $query->where('status', $status);
            }
        }

        $paginator = $query->paginate($perPage);
        /** @var list<VisitorPass> $items */
        $items = $paginator->items();

        return response()->json([
            'data' => VisitorPassResource::collection($items),
            'meta' => Pagination::meta($paginator),
        ]);
    }

    public function store(StoreVisitorPassRequest $request, VisitorPassService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        /** @var array{unit_number: string, visitor_name: string, visitor_phone?: ?string, purpose: string, vehicle_plate?: ?string, notes?: ?string, valid_from: string, valid_until: string} $validated */
        $validated = $request->validated();

        $pass = $service->createForUser($user, $validated);

        return response()->json([
            'data' => VisitorPassResource::make($pass),
        ], 201);
    }

    public function show(VisitorPass $visitorPass): JsonResponse
    {
        Gate::authorize('view', $visitorPass);

        return response()->json([
            'data' => VisitorPassResource::make($visitorPass),
        ]);
    }

    public function cancel(Request $request, VisitorPass $visitorPass, VisitorPassService $service): JsonResponse
    {
        Gate::authorize('cancel', $visitorPass);

        /** @var User $user */
        $user = $request->user();
        $updated = $service->cancel($user, $visitorPass);

        return response()->json([
            'data' => VisitorPassResource::make($updated),
        ]);
    }
}
