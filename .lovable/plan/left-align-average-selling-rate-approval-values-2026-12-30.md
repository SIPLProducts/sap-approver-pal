# Left-align Average Selling Rate approval values

## Confirmed issue
The screenshot shows whole-number rates on the left and a comma-formatted decimal rate on the right. The Average Selling Rate column (`AVG_RATE`) currently has no explicit alignment. The shared results table automatically right-aligns decimal-looking values unless the column explicitly chooses left alignment.

## Targeted change
In Average Selling Rate Approvals only:
- Set `align: "left"` for `AVG_RATE`, using the shared table's existing option so the header and every row use the same left edge.
- Set `singleLine: true` for `AVG_RATE` so its header and response cells cannot wrap or split.
- Give this column a 180px minimum width, increasing it only if layout checks demonstrate that more space is needed.
- Keep the existing cell value conversion, preserving received comma and decimal text rather than applying the shared table's automatic decimal formatting.

No shared-table changes are planned. Other columns, table design, filters, pagination, selection, Execute, Approve, Reject and all SAP settings and payloads stay unchanged.

## Verification
- Check reported build errors and run the existing relevant tests.
- Verify the real table with whole-number, decimal, comma-formatted and long rates across multiple rows and pages at 1280px and 1154px widths: header and cells share one left edge, values remain on one line and inside their column without overlap.
- Attempt read-only Execute with an available signed-in session. If live results or a session are unavailable, use a populated fixture of the real table and clearly report that limitation.
- Do not submit any real Approve or Reject request.
