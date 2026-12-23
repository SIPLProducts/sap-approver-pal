# Price Master Update: additional editable columns

## What you will see
When **Update** is selected and records are loaded with **Execute**, these existing response-table columns become editable in addition to the fields that are editable today:

- Escrow Chg, Trip Chg, Deactive, Kgs
- Manifest From Date, Manifest To Date, Trip Price, Valid From, Valid To
- CA Date, CA Number, Spc Handling Chg, Eqp Hire Chg, Un / Ln Chg, Others Chg
- 1 Ton, 5 Ton, 8 Ton, 10 Ton, 12 Ton, 15 Ton, 18 Ton, 20 Ton, 25 Ton, 30 Ton, 35 Ton

Each field uses the table's existing inline input and stores its edited value only on that row. Clicking **Update** continues to submit only the selected rows through the existing update flow.

**Display** mode remains fully read-only. Column names, column order, table styling, row selection, filters, pagination, credentials, SAP response dialogs, and every other screen stay unchanged.

## Technical details
- Update only `src/routes/_authenticated/imw.price-master.tsx`: extend `EditKey` and `EDITABLE_KEYS` with `ESCRO`, `TRIP`, `ZDEACTIVE`, `ZKGS`, `MF_VALID_FROM`, `MF_VALID_TO`, `TRIP_PRICE`, `VALID_FROM`, `VALID_TO`, `ZZ_CA_DATE`, `PRUEFLOS`, `SPE_HANDLING`, `EQP_HIRE`, `UNLOADING_LOAD`, `OTHERS`, `TON1`, `TON5`, `TON8`, `TON10`, `TON12`, `TON15`, `TON18`, `TON20`, `TON25`, `TON30`, and `TON35`.
- Reuse the current edit state and selected-row merge; keep Deactive as a text flag and date fields as inline text entry, with no new date-picker or layout design.
- No SAP API Settings or payload change is needed: `buildUpdateData` already includes all 26 keys and `updatePriceMaster` already sends them. Do not regenerate the SAP sync scripts.
- Add a focused payload test covering the newly editable values while preserving the existing serialization, including CA Number's numeric conversion.

## Verification
- Run the Price Master payload tests and the project typecheck/build check.
- In the running app, load a plant in **Update** mode and verify that all 26 requested fields accept edits, edits stay with their own rows, and the previously editable fields still work.
- Switch to **Display**, Execute again, and confirm none of these columns shows an input or selection checkbox.
- Do not submit a real Update to SAP during verification.
