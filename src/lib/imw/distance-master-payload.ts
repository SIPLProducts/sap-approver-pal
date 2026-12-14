type DistanceMasterRow = Record<string, unknown>;

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));

const distance = (value: unknown) => {
  const parsed = Number(text(value).trim());
  return Number.isFinite(parsed) ? parsed : 0;
};

const approvalDistance = (value: unknown) => {
  const parsed = Number(text(value).replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
};

export function buildDistanceMasterSavePayload(rows: DistanceMasterRow[], userName: string) {
  return {
    SAVE: rows.map((row) => ({
      user_name: userName,
      KUNNR: text(row.KUNNR),
      WERKS: text(row.WERKS),
      DISTANCE: distance(row.DISTANCE),
      REMARK: text(row.REMARK),
    })),
  };
}

export function buildDistanceMasterChangePayload(rows: DistanceMasterRow[], userName: string) {
  return {
    user_name: userName,
    modify: rows.map((row) => ({
      MANDT: text(row.MANDT),
      KUNNR: text(row.KUNNR),
      WERKS: text(row.WERKS),
      DISTANCE: distance(row.DISTANCE),
      REMARK: text(row.REMARK),
    })),
  };
}

export function buildDistanceMasterApprovePayload(row: DistanceMasterRow, userName: string) {
  return {
    approve: {
      MANDT: row.MANDT ?? "",
      KUNNR: row.KUNNR ?? "",
      WERKS: row.WERKS ?? "",
      DISTANCE: approvalDistance(row.DISTANCE),
      UPDATED_BY: row.UPDATED_BY ?? "",
      APPROV_BY: userName || (row.APPROV_BY ?? ""),
      STATUS: row.STATUS ?? "",
      REMARK: text(row.REMARK),
    },
  };
}

export function buildDistanceMasterRejectPayload(row: DistanceMasterRow, userName: string) {
  return {
    Reject: {
      MANDT: row.MANDT ?? "",
      KUNNR: row.KUNNR ?? "",
      WERKS: row.WERKS ?? "",
      DISTANCE: approvalDistance(row.DISTANCE),
      UPDATED_BY: row.UPDATED_BY ?? "",
      APPROV_BY: userName || (row.APPROV_BY ?? ""),
      STATUS: row.STATUS ?? "",
      REMARK: text(row.REMARK),
    },
  };
}
