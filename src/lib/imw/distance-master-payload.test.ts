import { describe, expect, it } from "vitest";
import {
  buildDistanceMasterChangePayload,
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
