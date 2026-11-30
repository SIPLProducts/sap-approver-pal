# Price Master Update – hide row checkboxes in Display mode

## Change
- In the Price Master response table, show the row-selection checkboxes only when the **Update** radio button is selected.
- In **Display** mode, the table shows records with no checkboxes and no select-all box.
- Update mode keeps its checkboxes, Update button, editing and API call exactly as today. Nothing else changes.

## Technical details
- `src/routes/_authenticated/imw.price-master.tsx`: change `showSelect` on `CloudscapeApprovalTable` to `showSelect={editable}` (`editable = mode === "update"`, already used for the Update button).
