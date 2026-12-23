# Price Master Update: CA Date date picker

Make CA Date use the same native `type="date"` input as the existing Manifest and Validity date fields when Update mode is selected.

## Changes

1. In `src/routes/_authenticated/imw.price-master.tsx`, add `ZZ_CA_DATE` to the existing `DATE_PICKER_KEYS` set.
2. Reuse the current date conversion helpers:
   - Existing SAP date values will populate the native date input correctly.
   - A selected date will continue to be stored and serialized as `DD-MM-YYYY`.
   - Clearing the picker will continue to produce an empty value.
3. Keep CA Date editable only in Update mode, with the existing column, input styling, row editing, validation, and Update payload behavior.
4. Make no changes to the API integration, SAP API Settings, payload field list, other columns, Display mode, or overall UI design.

## Verification

- Run the existing Price Master date-conversion and update-payload tests, including the existing `ZZ_CA_DATE` payload case.
- In a signed-in browser, use a read-only Execute in Update mode and confirm CA Date renders as `input type="date"`, an existing date is converted correctly, and choosing a date updates only the local row edit.
- Do not click Update or send any modification to SAP during verification. If no live rows are available, verify the populated table through a local fixture and report that limitation.
- Confirm the project checks remain clean.
