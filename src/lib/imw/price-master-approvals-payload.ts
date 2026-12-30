/** Preserve SAP row values; these flags are payload data, not checkbox state. */
function withApprovalFields(rows: ReadonlyArray<Record<string, unknown>>) {
  return rows.map((row) => ({
    ...row,
    AVG_SELL: row["AVG_SELL"] ?? "",
    FIN_RATE: row["FIN_RATE"] ?? "",
    CHECK_90: row["CHECK_90"] ?? "",
    PREV_PRICE: row["PREV_PRICE"] ?? "",
    STD_PRICE: row["STD_PRICE"] ?? "",
    PERCENT: row["PERCENT"] ?? "",
    CURR_PERCT: row["CURR_PERCT"] ?? "",
    // Keep SAP's own casing for Type; add TYPE only when the row has neither.
    ...("TYPE" in row || "Type" in row ? {} : { TYPE: "" }),
    ...("TYPE" in row && row["TYPE"] == null ? { TYPE: "" } : {}),
    APPROVE_BY: row["APPROVE_BY"] ?? "",
  }));
}

export function buildPriceMasterApprovePayload(rows: ReadonlyArray<Record<string, unknown>>, userName: string) {
  return { user_name: userName, Approve: withApprovalFields(rows) };
}

export function buildPriceMasterRejectPayload(rows: ReadonlyArray<Record<string, unknown>>, userName: string) {
  return { user_name: userName, reject: withApprovalFields(rows) };
}