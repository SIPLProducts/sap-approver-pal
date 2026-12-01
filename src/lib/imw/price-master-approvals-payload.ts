/** Preserve SAP row values; these flags are payload data, not checkbox state. */
function withApprovalFields(rows: ReadonlyArray<Record<string, unknown>>) {
  return rows.map((row) => ({
    ...row,
    AVG_SELL: row["AVG_SELL"] ?? "",
    FIN_RATE: row["FIN_RATE"] ?? "",
    CHECK_90: row["CHECK_90"] ?? "",
  }));
}

export function buildPriceMasterApprovePayload(rows: ReadonlyArray<Record<string, unknown>>) {
  return { Approve: withApprovalFields(rows) };
}

export function buildPriceMasterRejectPayload(rows: ReadonlyArray<Record<string, unknown>>) {
  return { reject: withApprovalFields(rows) };
}