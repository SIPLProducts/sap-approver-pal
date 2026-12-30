const NEW_BLANK = { PREV_PRICE: "", STD_PRICE: "", PERCENT: "", CURR_PERCT: "", TYPE: "", APPROVE_BY: "" };

import { describe, expect, it } from "vitest";
import {
  buildPriceMasterApprovePayload,
  buildPriceMasterRejectPayload,
} from "./price-master-approvals-payload";

const actions = [
  { name: "PMUA_APPROVE_API", rows: (rows: Record<string, unknown>[]) => buildPriceMasterApprovePayload(rows, "SARVIINFO").Approve },
  { name: "PMUA_REJECT_API", rows: (rows: Record<string, unknown>[]) => buildPriceMasterRejectPayload(rows, "SARVIINFO").reject },
];

for (const action of actions) {
  describe(action.name, () => {
    it("includes AVG_SELL without converting SAP strings or numbers", () => {
      expect(action.rows([{ AVG_SELL: "1250.00" }, { AVG_SELL: 42 }]).map((r) => r.AVG_SELL)).toEqual(["1250.00", 42]);
    });

    it("includes FIN_RATE without converting SAP strings or numbers", () => {
      expect(action.rows([{ FIN_RATE: "22.50" }, { FIN_RATE: 0 }]).map((r) => r.FIN_RATE)).toEqual(["22.50", 0]);
    });

    it("sends each row's CHECK_90 verbatim rather than as a checkbox boolean", () => {
      expect(action.rows([{ CHECK_90: "X" }, { CHECK_90: "x" }, { CHECK_90: "" }, { CHECK_90: "   " }]).map((r) => r.CHECK_90)).toEqual(["X", "x", "", "   "]);
    });

    it("includes all three keys as empty strings for missing or null values", () => {
      expect(action.rows([{}, { AVG_SELL: null, FIN_RATE: null, CHECK_90: null }])).toEqual([
        { AVG_SELL: "", FIN_RATE: "", CHECK_90: "", ...NEW_BLANK },
        { AVG_SELL: "", FIN_RATE: "", CHECK_90: "", ...NEW_BLANK },
      ]);
    });

    it("includes PREV_PRICE, STD_PRICE, PERCENT, CURR_PERCT, TYPE and APPROVE_BY with row values", () => {
      const row = { PREV_PRICE: "1000.00", STD_PRICE: 1200, PERCENT: "20", CURR_PERCT: "5.5", TYPE: "A", APPROVE_BY: "SARVIINFO" };
      expect(action.rows([row])[0]).toMatchObject(row);
    });

    it("sends the six new keys as empty strings when missing or null", () => {
      expect(action.rows([{}])[0]).toMatchObject(NEW_BLANK);
      expect(action.rows([{ PREV_PRICE: null, STD_PRICE: null, PERCENT: null, CURR_PERCT: null, TYPE: null, APPROVE_BY: null }])[0]).toMatchObject(NEW_BLANK);
    });

    it("keeps SAP's own Type casing without adding a duplicate TYPE key", () => {
      const result: Record<string, unknown> = action.rows([{ Type: "B" }])[0];
      expect(result["Type"]).toBe("B");
      expect("TYPE" in result).toBe(false);
    });

    it("preserves existing fields, row order and remarks without mutating SAP rows", () => {
      const rows = [
        Object.freeze({ WERKS: "3601", PRICE: "1,250.00", PRICE_REMARKS: " typed remark ", AVG_SELL: "10", FIN_RATE: 2, CHECK_90: "x", EXTRA_SAP_FIELD: "unchanged" }),
        Object.freeze({ WERKS: "3602", PRICE: 0, PRICE_REMARKS: "", AVG_SELL: "20", FIN_RATE: 3, CHECK_90: "" }),
      ];
      const before = JSON.stringify(rows);
      const result = action.rows(rows);
      expect(result).toEqual(rows.map((r) => ({ ...NEW_BLANK, ...r })));
      expect(result[0]).not.toBe(rows[0]);
      expect(JSON.stringify(rows)).toBe(before);
    });
  });
}

it("retains the exact Approve and reject array wrappers", () => {
  const row = { AVG_SELL: "10", FIN_RATE: "2", CHECK_90: "X" };
  expect(buildPriceMasterApprovePayload([row], "SARVIINFO")).toEqual({ user_name: "SARVIINFO", Approve: [{ ...row, ...NEW_BLANK }] });
  expect(buildPriceMasterRejectPayload([row], "SARVIINFO")).toEqual({ user_name: "SARVIINFO", reject: [{ ...row, ...NEW_BLANK }] });
});

it("sends the signed-in SAP user at the top level, not a row's requester or approver", () => {
  const row = { USER_ID2: "REQUESTER", USER_ID_APP: "OLD_APPROVER", PRICE: "143.00" };
  for (const userName of ["SARVIINFO", "OTHER_LOGIN"]) {
    const payload = JSON.parse(JSON.stringify(buildPriceMasterApprovePayload([row], userName)));
    expect(payload.user_name).toBe(userName);
    expect(payload.Approve[0]).toMatchObject(row);
    expect(payload.Approve[0]).not.toHaveProperty("user_name");
  }
});

it("sends the signed-in SAP user at the top level of Reject without replacing row identities", () => {
  const row = Object.freeze({ USER_ID2: "REQUESTER", USER_ID_APP: "OLD_APPROVER", PRICE: "143.00", PRICE_REMARKS: " rejection remark " });
  for (const userName of ["SARVIINFO", "OTHER_LOGIN"]) {
    const payload = JSON.parse(JSON.stringify(buildPriceMasterRejectPayload([row], userName)));
    expect(payload.user_name).toBe(userName);
    expect(payload.reject[0]).toMatchObject(row);
    expect(payload.reject[0]).not.toHaveProperty("user_name");
    expect(payload).not.toHaveProperty("Approve");
  }
});