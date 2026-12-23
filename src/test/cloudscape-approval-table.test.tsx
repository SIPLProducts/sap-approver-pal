import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CloudscapeApprovalTable } from "@/components/aws/cloudscape-approval-table";

type Row = { VEHICLECAP: string; NETWT: string };
const row = { VEHICLECAP: "23.890", NETWT: "22.000" };

function renderTable(preserveRaw: boolean) {
  return renderToStaticMarkup(
    <CloudscapeApprovalTable<Row>
      title="Vehicle Master"
      rows={[row]}
      rowKey={() => "row-1"}
      columns={[
        { id: "VEHICLECAP", header: "Material Qty", preserveRaw, cell: (r) => r.VEHICLECAP },
        { id: "NETWT", header: "Net Weight", preserveRaw, cell: (r) => r.NETWT },
      ]}
    />,
  );
}

describe("CloudscapeApprovalTable raw quantity display", () => {
  it("renders exact response strings without amount rounding", () => {
    const html = renderTable(true);
    expect(html).toContain(">23.890</td>");
    expect(html).toContain(">22.000</td>");
    expect(html).not.toContain(">23.89</td>");
    expect(html).not.toContain(">22.00</td>");
  });

  it("keeps automatic amount formatting for columns that do not opt out", () => {
    const html = renderTable(false);
    expect(html).toContain(">23.89</td>");
    expect(html).toContain(">22.00</td>");
  });
});
