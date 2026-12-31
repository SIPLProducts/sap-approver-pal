/** Execute contract; existing mode-dependent inputs stay unchanged. */
export function buildPriceMasterFetchPayload(data: {
  plants: string[];
  customer?: string;
  mode: "display" | "update";
  user_name?: string;
  password?: string;
}, sapUserId: string) {
  const userId = sapUserId.trim();
  if (!userId) throw new Error("Could not determine the signed-in SAP user.");
  const isUpdate = data.mode === "update";
  const customer = (data.customer ?? "").trim();
  return {
    get_data: {
      user_id: userId,
      plant: data.plants.map((p) => ({ plant: p })),
      kunnr: customer ? [{ kunnr: customer }] : [],
      R_DIS: isUpdate ? "" : "X",
      R_UPD: isUpdate ? "X" : "",
      user_name: isUpdate ? (data.user_name ?? "").trim() : "",
      PASSWORD: isUpdate ? (data.password ?? "") : "",
    },
  };
}

/** Update contract only; response display flags and row selection stay separate. */
const UPDATE_FIELDS = [
  "WERKS", "KUNNR", "ZCUST_NAME", "WST_TYPE", "MATNR", "PRICE",
  "AVG_SELL", "FIN_RATE", "CHECK_90",
  "ZCHECK", "ESCRO", "TRIP", "ZDEACTIVE", "ZKGS", "LUMSUMM", "INCLUSIVE",
  "MF_QTY", "MF_VALID_FROM", "MF_VALID_TO", "PRICE_WB02", "TRIP_PRICE",
  "VALID_FROM", "VALID_TO", "ZZ_CA_DATE", "PRUEFLOS", "SPE_HANDLING",
  "EQP_HIRE", "UNLOADING_LOAD", "OTHERS", "TON1", "TON5", "TON8", "TON10",
  "TON12", "TON15", "TON18", "TON20", "TON25", "TON30", "TON35", "PRICE_REMARKS",
] as const;

const NUMERIC_FIELDS = new Set<string>(["PRICE", "PRUEFLOS"]);

export function buildUpdateData(row: Record<string, unknown>) {
  const out: Record<string, string | number> = {};
  for (const key of UPDATE_FIELDS) {
    const raw = row[key];
    const s = raw === null || raw === undefined ? "" : String(raw).trim();
    if (NUMERIC_FIELDS.has(key)) {
      const n = Number(s.replace(/,/g, ""));
      out[key] = Number.isFinite(n) ? n : 0;
    } else {
      out[key] = s;
    }
  }
  return out;
}

export function buildPriceMasterUpdatePayload(row: Record<string, unknown>, sapUserId: string) {
  const userName = sapUserId.trim();
  if (!userName) throw new Error("Could not determine the signed-in SAP user.");
  return { update: { user_name: userName, data: buildUpdateData(row) } };
}