# Vehicle Master blank defaults and Price Master editable columns

## 1. Vehicle Master – New Record starts with empty quantity fields

When New Record is checked and Execute runs, the two columns below show empty input boxes instead of 0:

- Material Qty - RTO-CAPACITY (in Tons)
- Material Net Weight * 90%

The user types the values in manually. Because both fields are already mandatory for New Record Save, an untouched empty box is flagged by the existing "required" message and red border, and nothing is sent to SAP until it is filled.

Unchanged: normal (non-New Record) mode still shows the values SAP returns, including 0; all other columns, Vehicle Tonnage picker, Save/Change/Delete requests, SAP messages and refresh behave as today.

## 2. Price Master – Inclusive, Lumpsum and Manifest Qty editable in Update mode

With Update selected and Execute run, the table shows input boxes for:

- Inclusive
- Lumsum (Lumpsum)
- Manifest Qty

alongside the existing editable Price, ZWB02 Price and Price Remarks. Display mode stays fully read-only. The edited values are sent when the user clicks Update, in the same fields the Update request already carries today, so no SAP API Settings or payload structure changes are needed.

Unchanged: column order, other columns, row selection (Update mode only), Execute request, Update request shape, credentials dialog and SAP messages.

## Technical details

- `src/routes/_authenticated/imw.vehicle-master.tsx`: in the fetch `onSuccess`, when the request was made with New Record (`check === "X"`), replace `VEHICLECAP` and `NETWT` values that are numerically zero (e.g. `0`, `"0"`, `"0.000"`) with `""`. Non-New Record rows are untouched. Existing `findMissingVehicleFields` already treats `""` as missing.
- `src/routes/_authenticated/imw.price-master.tsx`: add `INCLUSIVE`, `LUMSUMM`, `MF_QTY` to `EDITABLE_KEYS` and the `EditKey` type. Inclusive and Lumsum render as left-aligned text inputs (they may hold flags such as "X"); Manifest Qty uses the existing right-aligned decimal input style. `submitUpdate` already merges `edits` into the row, and `buildUpdateData` already serializes these three keys as trimmed strings.
- Add a small unit test confirming `buildUpdateData` carries edited INCLUSIVE/LUMSUMM/MF_QTY values, and a test for the Vehicle Master zero-blanking helper (extracted as a pure function in `src/lib/imw/`).
- No database, SAP API Settings or sync-script changes.
