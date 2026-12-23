# avms — Product Requirements Document

## Users & Problems
- **Residents (`user`):** Need a fast way to pre-register guests, deliveries, and service technicians without calling the gate or handing out permanent codes.
- **Security / Building Manager (`admin`):** Need to verify visitor authorization in seconds at the gate and maintain an accurate entry/exit log.
- **Visitors:** Need a simple, login-free digital pass they can open on their phone and show at the gate.

## Features & Acceptance Criteria

### 1. Visitor Pass Creation & Management (Resident)
- Residents can create a visitor pass with: `visitor_name`, `unit_number`, `purpose` (`guest`, `delivery`, `service`, `other`), `valid_from`, `valid_until`, optional `visitor_phone`, `vehicle_plate`, and `notes`.
- System generates a unique 6-character entry code (`AVM-XXXXXX` or `6` alphanumeric chars) and an unguessable `pass_token`.
- Residents can view their passes, copy the shareable link (`/passes/{token}`), and cancel any `expected` pass.
- Residents cannot view or cancel another resident's pass.

### 2. Shareable Public Visitor Pass (`/passes/{token}`)
- Anyone with the `pass_token` link can view the pass without logging in.
- Displays building name (`avms`), visitor name, unit number, purpose, valid time window, status badge, entry code, and an inline SVG QR badge.
- Shows clear visual states for `expected`, `checked_in`, `checked_out`, `cancelled`, and `expired`.
- Does not expose the resident's email or private account details.

### 3. Gate Check-In Desk (`/gate`, Admin only)
- Only `admin` users can access `/gate` and `/api/v1/admin/gate/*`.
- Security can look up a pass by entry code or search today's expected/active passes by visitor name or unit number.
- One-click **Check In** transitions `expected` -> `checked_in` (records `checked_in_at` and `checked_in_by`), rejecting expired or cancelled passes.
- One-click **Check Out** transitions `checked_in` -> `checked_out` (records `checked_out_at` and `checked_out_by`).

## Out of Scope (for v1)
- SMS/WhatsApp push notifications, recurring passes, multi-building tenancy, online payments, and camera OCR.
