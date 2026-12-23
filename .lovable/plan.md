# Price Master date inputs and Vehicle Master exact quantities

## What you will see

### Price Master Update
- In **Update** mode, **Manifest From Date**, **Manifest To Date**, **Valid From**, and **Valid To** use `type="date"` inputs with the browser date picker.
- Existing dates are converted only for display inside the date input. A selected date is stored in the existing **DD-MM-YYYY** format, so the Update payload contract stays unchanged.
- **Display** mode remains read-only. **CA Date** and every other editable column keep their current input behavior and styling.

### Vehicle Master Approvals
- After **Execute**, **Material Qty - RTO-CAPACITY (in Tons)** and **Material Net Weight * 90%** display the original `VEHICLECAP` and `NETWT` response strings exactly, including trailing zeroes such as `23.890` and `22.000`.
- These two columns skip number conversion and automatic amount formatting. Pending/Completed/Rejected behavior, row selection, Approve/Reject, and all other columns remain unchanged.

## Technical details
- Add small browser-safe date-input conversion helpers to `src/lib/imw/price-master-display.ts`: supported SAP/date strings become `YYYY-MM-DD` for the native input, and picker selections become `DD-MM-YYYY` for the existing edit state. Blank and SAP zero dates remain blank.
- Update only the four requested fields in `src/routes/_authenticated/imw.price-master.tsx`; leave `buildUpdateData`, server functions, API mappings, and payload construction untouched.
- In `src/routes/_authenticated/imw.vehicle-master-approvals.tsx`, return `VEHICLECAP` and `NETWT` directly as strings instead of passing them through `Number`.
- Add an opt-in raw-value column option to `CloudscapeApprovalTable` so these two columns can bypass its automatic `formatAmount` call without affecting any other screen. Keep the existing alignment and table styling.
- Add focused tests for date-input/payload-format conversion and exact vehicle quantity strings. No SAP API Settings changes or sync-script regeneration are needed.

## Verification
- Run the focused tests and review the project build/typecheck result.
- In the running app, use simulated SAP rows to confirm all four inputs are `type="date"`, picker selections update only their own rows, and the existing DD-MM-YYYY update values are preserved without submitting a real SAP update.
- Load simulated Vehicle Master Approvals rows and confirm `23.890` and `22.000` appear exactly, including after table search/pagination rendering, while the other columns and Pending selection behavior remain unchanged.
