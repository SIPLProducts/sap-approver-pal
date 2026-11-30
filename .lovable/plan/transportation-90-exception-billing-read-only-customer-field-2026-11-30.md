# Transportation (90%) Exception Billing – read-only Customer fields outside New Record

## Change
- When **New Record** is unchecked, the response table shows **Customer** and **Customer Name** as plain text instead of the dropdown pickers, so they can't be changed.
- When **New Record** is checked, both stay as today's editable pickers.
- Check Value and Remarks stay editable in both modes. APIs, payloads, Delete, Save, layout and other columns are unchanged.

## Technical details
- `src/routes/_authenticated/imw.transportation-exception-billing.tsx`: in the KUNNR and NAME1 cells render `displayValue(row, ...)` when `!newRecord`, otherwise the existing `CustomerSelect`; add `newRecord` to the columns `useMemo` dependencies. The read-only state follows the New Record checkbox, the same as the existing column hiding.
