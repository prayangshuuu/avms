# avms — 3-Minute Demo Script

## The Problem (2 sentences)
Apartment gates still rely on paper logbooks and ad-hoc phone calls to residents, causing long queues and unverified entries. **avms** lets residents issue time-bounded digital visitor passes in seconds that security can verify and check in with one click.

## Demo Accounts
- **Resident:** `demo.user@avms.local` / `password`
- **Building Security / Admin:** `demo.admin@avms.local` / `password`

## Click-Through Steps
1. **Landing Page (`/`):** Show the avms apartment visitor management overview and click **Sign In** (or **Demo Resident**).
2. **Resident Dashboard (`/dashboard`) & Passes (`/passes`):**
   - View existing demo passes (expected, checked in, checked out).
   - Click **New Visitor Pass**, enter Visitor Name (`Jordan Lee`), Unit (`B-1204`), Purpose (`Guest`), and submit.
   - **The Moment to Remember:** See the new pass appear immediately with its unique entry code (e.g. `AVM-XXXX`). Click **Copy Pass Link** and open `/passes/{token}` in a new tab (or incognito) to show the login-free digital pass with its QR badge.
3. **Gate Check-In Desk (`/gate`):**
   - Sign in as Admin (`demo.admin@avms.local`) and open **Gate Check-In** (`/gate`).
   - Paste or type the entry code `AVM-XXXX` into the **Quick Code Lookup** box -> click **Verify & Check In**.
   - See the status flip to **Checked In** with timestamp. Click **Check Out** to complete the visit.

## 5 Questions a Judge or Customer Will Ask
1. **Do visitors need to install an app or create an account?** No — they open a single shareable web link (`/passes/{token}`) on any phone browser.
2. **What if a visitor arrives after the pass expires?** The Gate Desk rejects expired passes with a clear message and prevents check-in.
3. **Can one resident see another resident's visitors?** No — strict policy checks enforce that residents only see and cancel their own passes.
4. **Is there an audit trail?** Yes — every pass creation, cancellation, check-in, and check-out records timestamps, staff ID, and audit events.
5. **Can this run without external paid services?** Yes — QR badges, email OTP (via local inbox), and database run 100% self-contained.
