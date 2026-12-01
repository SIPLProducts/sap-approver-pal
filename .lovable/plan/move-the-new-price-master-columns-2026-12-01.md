# Move the new Price Master columns

Move the three new columns from the end of the Price Master Update response table to immediately after **Price**, in this order:

1. Average Selling Rate (`AVG_SELL`)
2. Financial Base Rate (`FIN_RATE`)
3. 90% Exception Billing (`CHECK_90`)

Keep all other columns in their existing relative order. Preserve the read-only text values and API-driven checkbox behavior in both Display and Update modes.

## Technical details

- Reorder only the three entries in the screen’s `COLUMN_DEFS` list.
- Leave SAP API Settings, request payloads, response mappings, selection, editing, and styling unchanged.
- Check the application for errors and verify the resulting table column order.