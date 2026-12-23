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

describe("CloudscapeApprovalTable left-aligned quantity columns", () => {
  it("keeps decimal and whole values on the same side of the column", () => {
    const html = renderToStaticMarkup(
      <CloudscapeApprovalTable<Row>
        title="Vehicle Master"
        rows={[row, { VEHICLECAP: "25", NETWT: "22.5" }]}
        rowKey={(r) => r.VEHICLECAP}
        columns={[
          { id: "VEHICLECAP", header: "Material Qty", align: "left", preserveRaw: true, singleLine: true, cell: (r) => r.VEHICLECAP },
          { id: "NETWT", header: "Net Weight", align: "left", preserveRaw: true, singleLine: true, cell: (r) => r.NETWT },
        ]}
      />,
    );
    expect(html).not.toContain("text-align:right");
    for (const value of ["23.890", "25", "22.000", "22.5"]) expect(html).toContain(`>${value}</td>`);
  });

  it("still right-aligns decimal values in columns without the left option", () => {
    expect(renderTable(true)).toContain("text-align:right");
  });
});
