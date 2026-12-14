import { describe, expect, it } from "vitest";
import {
  buildDistanceMasterApprovePayload,
  buildDistanceMasterChangePayload,
  buildDistanceMasterRejectPayload,
  buildDistanceMasterSavePayload,
} from "./distance-master-payload";

describe("Distance Master REMARK payloads", () => {
  it("sends each selected row's latest remark through DM_SAVE_API", () => {
    const rows = [
      { KUNNR: "000100001", WERKS: "3601", DISTANCE: "12.5", REMARK: "First entered remark" },
      { KUNNR: "000100002", WERKS: "3602", DISTANCE: "8", REMARK: "Latest edited remark" },
    ];

    expect(buildDistanceMasterSavePayload(rows, "SAPUSER")).toEqual({
      SAVE: [
        { user_name: "SAPUSER", KUNNR: "000100001", WERKS: "3601", DISTANCE: 12.5, REMARK: "First entered remark" },
        { user_name: "SAPUSER", KUNNR: "000100002", WERKS: "3602", DISTANCE: 8, REMARK: "Latest edited remark" },
      ],
    });
  });

  it("sends each selected row's latest remark through DM_Change_API", () => {
    const rows = [
      { MANDT: "300", KUNNR: "000100001", WERKS: "3601", DISTANCE: "12.5", REMARK: "Changed remark" },
      { MANDT: "300", KUNNR: "000100002", WERKS: "3602", DISTANCE: "8", REMARK: "Second row remark" },
    ];

    expect(buildDistanceMasterChangePayload(rows, "SAPUSER")).toEqual({
      user_name: "SAPUSER",
      modify: [
        { MANDT: "300", KUNNR: "000100001", WERKS: "3601", DISTANCE: 12.5, REMARK: "Changed remark" },
        { MANDT: "300", KUNNR: "000100002", WERKS: "3602", DISTANCE: 8, REMARK: "Second row remark" },
      ],
    });
  });

  it("keeps existing conversions and sends an empty remark when missing or null", () => {
    expect(buildDistanceMasterSavePayload([{ DISTANCE: "not-a-number" }], "SAPUSER").SAVE[0]).toEqual({
      user_name: "SAPUSER",
      KUNNR: "",
      WERKS: "",
      DISTANCE: 0,
      REMARK: "",
    });
    expect(buildDistanceMasterChangePayload([{ REMARK: null }], "SAPUSER").modify[0]).toEqual({
      MANDT: "",
      KUNNR: "",
      WERKS: "",
      DISTANCE: 0,
      REMARK: "",
    });
  });
});

describe("Distance Master approval REMARK payloads", () => {
  it("passes the selected row remark through DM_APPROVALS_APPROVE_API", () => {
    expect(buildDistanceMasterApprovePayload({
      MANDT: "300",
      KUNNR: "000100001",
      WERKS: "3601",
      DISTANCE: "12.5",
      UPDATED_BY: "CREATOR",
      APPROV_BY: "ROWAPPROVER",
      STATUS: "P",
      REMARK: "Approve this selected row",
    }, "SAPUSER")).toEqual({
      approve: {
        MANDT: "300",
        KUNNR: "000100001",
        WERKS: "3601",
        DISTANCE: 12.5,
        UPDATED_BY: "CREATOR",
        APPROV_BY: "SAPUSER",
        STATUS: "P",
        REMARK: "Approve this selected row",
      },
    });
  });

  it("passes the selected row remark through DM_APPROVALS_REJECT_API", () => {
    expect(buildDistanceMasterRejectPayload({
      MANDT: "300",
      KUNNR: "000100002",
      WERKS: "3602",
      DISTANCE: "8",
      UPDATED_BY: "CREATOR2",
      APPROV_BY: "ROWAPPROVER2",
      STATUS: "P",
      REMARK: "Reject this selected row",
    }, "SAPUSER")).toEqual({
      Reject: {
        MANDT: "300",
        KUNNR: "000100002",
        WERKS: "3602",
        DISTANCE: 8,
        UPDATED_BY: "CREATOR2",
        APPROV_BY: "SAPUSER",
        STATUS: "P",
        REMARK: "Reject this selected row",
      },
    });
  });

  it("sends an empty remark when the selected row value is missing or null", () => {
    expect(buildDistanceMasterApprovePayload({ REMARK: null }, "SAPUSER").approve.REMARK).toBe("");
    expect(buildDistanceMasterRejectPayload({}, "SAPUSER").Reject.REMARK).toBe("");
  });

  it("preserves comma-formatted distance conversion and the approver fallback", () => {
    const row = { DISTANCE: "1,234.50", APPROV_BY: "ROWAPPROVER" };
    expect(buildDistanceMasterApprovePayload(row, "").approve).toMatchObject({
      DISTANCE: 1234.5,
      APPROV_BY: "ROWAPPROVER",
    });
    expect(buildDistanceMasterRejectPayload(row, "").Reject).toMatchObject({
      DISTANCE: 1234.5,
      APPROV_BY: "ROWAPPROVER",
    });
  });
});
