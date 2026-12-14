# Vehicle Master: required fields on Save (New Record)

## What changes for the user
When New Record is checked and the user clicks **Save**, every field of each selected row must be filled:

- Plant
- Vehicle Number
- Material Qty - RTO-CAPACITY (in Tons)
- Material Net Weight * 90%
- Vehicle Tonnage
- Vehicle Type
- Transport Name

If any selected row has an empty field (blank or spaces only):
- The Save API is **not** called.
- The existing popup opens with one error line per incomplete row, for example: `Row 2 (Vehicle Number MH12AB1234): Vehicle Type, Transport Name are required.` Rows with no vehicle number are named by their position only.
- The empty cells in the selected rows get a red border, which clears as soon as the user fills that cell.

When every selected row is complete, Save works exactly as it does now: same payload, same SAP popup, same refresh after success.

## Not changing
- Change and Delete (non-New Record mode) keep their current behaviour with no new checks.
- Unselected rows are never checked.
- Execute, the Vehicle Tonnage dropdown, row selection, the Save API settings, the payload and the table layout stay as they are.

## Technical details
- New pure helper `src/lib/imw/vehicle-master-validation.ts`: `VEHICLE_MASTER_REQUIRED_FIELDS` (WERKS, VEHICLENO, VEHICLECAP, NETWT, VEH_CAP, VEH_TYPE, TRANSPORT_NAME with their column labels) and `findMissingVehicleFields(rows)` returning, per row key, the list of empty fields (trimmed string check).
- `imw.vehicle-master.tsx`, `save()`: run the helper on the selected rows before `getSaveCfg()`/`runApi`; if anything is missing, store the missing set in state, show `swalSapResponse` with `ok: false` results, and return.
- Editable inputs, the Plant picker and the Vehicle Tonnage picker get a `border-destructive` class when their row/field is in the missing set; `updateRow` removes that field from the set on edit. The set is cleared on Execute and Reset. Add the state to the columns `useMemo` dependencies.
- Tests in `src/lib/imw/vehicle-master-validation.test.ts`: all filled → no errors; blank and whitespace-only values flagged; only the empty fields listed per row.
- Add an AGENTS.md rule: Vehicle Master New Record required-field validation lives in a pure helper, run before any SAP Save call.
