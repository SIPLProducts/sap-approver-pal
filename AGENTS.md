# Project rules

- SAP API Settings move between environments only via `scripts/generate-sap-sync.py`, which writes both `scripts/sync-sap-config.sql` (idempotent, one transaction) and the read-only `scripts/check-sap-config.sql`; regenerate both together — why: settings live in the database, not the app build, and the check must match the sync's expected list.
- IWM screens use dedicated authenticated routes, screen permission keys, and the shared IWM Plant F4 selector; keep each screen's SAP request isolated to its specified API contract so new screens do not alter existing flows.
- Price Master response-only flag interpretation lives in a browser-safe display helper, separate from SAP payload construction — why: status indicators must not alter update contracts or row selection.
- Price Master update serialization lives in a pure payload helper — why: SAP field contracts can be tested without invoking authenticated server functions.
- Price Master Approve/Reject payloads share a pure helper that preserves full SAP rows and ensures additional response fields are present — why: both contracts stay aligned without using Update serialization or display-checkbox state.
- Vehicle Master New Record required-field validation lives in a pure helper (`src/lib/imw/vehicle-master-validation.ts`) and runs before any SAP Save call — why: incomplete rows must never reach SAP and the rule stays testable.
