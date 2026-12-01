# Price Master Update: three additional response columns

## Requested changes
- Append these columns after the existing columns, preserving their order, layout, and styling:
  - `AVG_SELL` — **Average Selling Rate**, displayed as a normal read-only value.
  - `FIN_RATE` — **Financial Base Rate**, displayed as a normal read-only value.
  - `CHECK_90` — **90% Exception Billing**, displayed as a read-only checkbox in each row.
- Bind each checkbox directly to that row’s API value: `X` or `x` is checked; empty, whitespace-only, missing, or null values are unchecked. Trim surrounding whitespace before comparing. Other values are unchecked.
- Show the new columns in both Display and Update modes. CHECK_90 is an API status indicator, not a row-selection checkbox or a new editable field.

## SAP API Settings
- Add the three response mappings to **IMW_PMU_FETCH_API**, following its existing naming convention:
  - `[].AVG_SELL` → `avg_sell`
  - `[].FIN_RATE` → `fin_rate`
  - `[].CHECK_90` → `check_90`
- Append them after existing response mappings without replacing or changing existing fields.
- Regenerate **both** environment sync and read-only check scripts through `scripts/generate-sap-sync.py`.

## Preserve existing behavior
- Do not change Execute or Update request payloads, API endpoints, credentials, response fetching, editable fields, row-selection behavior, filters, pagination, or other screens.
- Keep Display-mode row-selection checkboxes hidden and Update-mode selection unchanged.

## Technical details and validation
- Extend the Price Master table definitions and use the existing checkbox styling for the CHECK_90 cell.
- The fetch function already returns full row objects, so no fetching or response transformation change is needed.
- Add focused tests for checked values (`X`, `x`) and unchecked empty/blank values, including independent per-row state.
- Verify table rendering and unchanged selection/editing behavior in both modes; confirm the three response mappings are saved and both generated scripts reflect them.
- Validate against a real SAP response when available; clearly report if SAP access prevents that check.
