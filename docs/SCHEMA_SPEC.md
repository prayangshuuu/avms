# avms — Schema Specification (Additions)

## `visitor_passes`

| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `bigIncrements` | Primary key |
| `user_id` | `foreignId` | References `users.id`, `cascadeOnDelete()` |
| `unit_number` | `string(32)` | Apartment/unit identifier (e.g., `A-402`) |
| `visitor_name` | `string(120)` | Visitor full name |
| `visitor_phone` | `string(32)` | Nullable |
| `purpose` | `string(32)` | `guest`, `delivery`, `service`, `other` |
| `vehicle_plate` | `string(32)` | Nullable |
| `notes` | `string(500)` | Nullable |
| `entry_code` | `string(12)` | Unique uppercase code (e.g., `AVM-4K9P`) |
| `pass_token` | `string(64)` | Unique random URL-safe token for `/passes/{token}` |
| `status` | `string(24)` | Indexed: `expected`, `checked_in`, `checked_out`, `cancelled`, `expired` |
| `valid_from` | `timestamp` | Start of valid entry window |
| `valid_until` | `timestamp` | End of valid entry window |
| `checked_in_at` | `timestamp` | Nullable |
| `checked_out_at` | `timestamp` | Nullable |
| `checked_in_by` | `foreignId` | Nullable, references `users.id`, `nullOnDelete()` |
| `checked_out_by` | `foreignId` | Nullable, references `users.id`, `nullOnDelete()` |
| `created_at`, `updated_at` | `timestamps` | Standard Laravel timestamps |

**Indexes:**
- `entry_code` (unique)
- `pass_token` (unique)
- `(user_id, status, valid_from)`
- `(status, valid_from)`

**Account Deletion:**
- Deleting a resident (`users.id`) cascades and deletes their `visitor_passes`.
- Deleting an admin (`checked_in_by` / `checked_out_by`) sets those columns to `NULL` so the building log remains intact.
