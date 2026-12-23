# avms — API Specification (v1 Additions)

All endpoints live under `/api/v1` and follow the standard envelope (`data`, `meta`) and `ApiException` error format (`error.code`, `error.message`, `error.details`).

## Resident Visitor Passes (`auth:sanctum`, verified, legal accepted)

### `GET /api/v1/visitor-passes`
- **Access:** Authenticated resident (returns only own passes) or admin.
- **Query params:** `status` (optional: `expected`, `checked_in`, `checked_out`, `cancelled`, `expired`), `per_page` (default 20, max 100).
- **Response:** Paginated list of `VisitorPassResource`.

### `POST /api/v1/visitor-passes`
- **Access:** Authenticated user.
- **Body:** `visitor_name` (required, string, max 120), `unit_number` (required, string, max 32), `purpose` (required, in `guest,delivery,service,other`), `valid_from` (required, ISO datetime), `valid_until` (required, ISO datetime, after `valid_from`), `visitor_phone` (optional, string, max 32), `vehicle_plate` (optional, string, max 32), `notes` (optional, string, max 500).
- **Response (201):** `VisitorPassResource` including `entry_code`, `pass_token`, and `share_url`.

### `GET /api/v1/visitor-passes/{visitorPass}`
- **Access:** Owner (`user_id === auth.id`) or admin. Returns `403` for other users.

### `POST /api/v1/visitor-passes/{visitorPass}/cancel`
- **Access:** Owner or admin.
- **Rules:** Only `expected` passes can be cancelled; otherwise returns `422` (`ApiException`).

## Gate Check-In Desk (`auth:sanctum`, `admin` role)

### `GET /api/v1/admin/gate/passes`
- **Access:** Admin only (`403` for `user`).
- **Query params:** `q` (optional search on `entry_code`, `visitor_name`, `unit_number`), `status` (optional).
- **Response:** Paginated list of passes ordered by `valid_from` asc / `created_at` desc.

### `POST /api/v1/admin/gate/lookup`
- **Access:** Admin only.
- **Body:** `entry_code` (required, string).
- **Response:** Matching `VisitorPassResource` or `404` (`VISITOR_PASS_NOT_FOUND`).

### `POST /api/v1/admin/gate/passes/{visitorPass}/check-in`
- **Access:** Admin only.
- **Rules:** Pass must be `expected` and `valid_until` must not be in the past; otherwise returns `422`. Sets `status = checked_in`, `checked_in_at = now()`, `checked_in_by = auth.id`.

### `POST /api/v1/admin/gate/passes/{visitorPass}/check-out`
- **Access:** Admin only.
- **Rules:** Pass must be `checked_in`; otherwise returns `422`. Sets `status = checked_out`, `checked_out_at = now()`, `checked_out_by = auth.id`.
