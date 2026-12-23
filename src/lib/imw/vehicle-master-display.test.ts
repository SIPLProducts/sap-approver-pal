import { describe, expect, it } from "vitest";
import { rawVehicleApprovalQuantity } from "./vehicle-master-display";

describe("Vehicle Master Approvals raw quantities", () => {
  it("preserves VEHICLECAP and NETWT response strings exactly", () => {
    expect(rawVehicleApprovalQuantity("23.890")).toBe("23.890");
    expect(rawVehicleApprovalQuantity("22.000")).toBe("22.000");
  });

  it("does not round, group, or trim non-blank response values", () => {
    expect(rawVehicleApprovalQuantity("001.2300")).toBe("001.2300");
    expect(rawVehicleApprovalQuantity("1,234.500")).toBe("1,234.500");
    expect(rawVehicleApprovalQuantity("123456789.1234567890")).toBe("123456789.1234567890");
  });

  it("keeps the existing blank fallback", () => {
    expect(rawVehicleApprovalQuantity("")).toBe("—");
    expect(rawVehicleApprovalQuantity(null)).toBe("—");
  });
});
