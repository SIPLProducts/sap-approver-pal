import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Filter, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { PageHeader } from "@/components/exec/page-header";
import { PlantMultiSelect } from "@/components/sap/plant-multi-select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActiveContext } from "@/hooks/use-active-context";
import { getVehicleMasterGetConfig, getVmChangeConfig, getVmDeleteConfig, getVmSaveConfig, getVmF4Config } from "@/lib/sap/customer.functions";
import { CustomerSelect } from "@/components/sap/customer-select";
import { swalSapResponse } from "@/lib/mm/swal";
import { describeMissingVehicleFields, findMissingVehicleFields } from "@/lib/imw/vehicle-master-validation";
import { blankNewRecordZeros } from "@/lib/imw/vehicle-master-defaults";
import { extractSapMessage } from "@/lib/mm/sap-message";
import { runSapApi } from "@/lib/sap/sap.functions";
import {
  CloudscapeApprovalTable,
  type CloudscapeColumn,
} from "@/components/aws/cloudscape-approval-table";

export const Route = createFileRoute("/_authenticated/imw/vehicle-master")({
  head: () => ({
    meta: [
      { title: "Vehicle Master — IWM Approvals" },
      {
        name: "description",
        content: "View vehicle master information for a selected IWM plant.",
      },
      { property: "og:title", content: "Vehicle Master — IWM Approvals" },
      {
        property: "og:description",
        content: "View vehicle master information for a selected IWM plant.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VehicleMasterPage,
});

type Row = Record<string, unknown> & { __vmRowKey: string };

function extractRows(payload: unknown): Record<string, unknown>[] {
  const isObj = (r: unknown): r is Record<string, unknown> => !!r && typeof r === "object";
  if (Array.isArray(payload)) return payload.filter(isObj);
  if (!isObj(payload)) return [];
  const data = payload;
  const candidates = [data.DATA, (data.data as Record<string, unknown> | undefined)?.DATA, data.data, data.get_data];
  const rows = candidates.find(Array.isArray);
  if (Array.isArray(rows)) return rows.filter(isObj);
  for (const value of Object.values(data)) if (Array.isArray(value)) return value.filter(isObj);
  return [];
}

function VehicleMasterPage() {
  const { activePlants } = useActiveContext();
  const [plants, setPlants] = useState<string[]>(activePlants);
  const [newRecord, setNewRecord] = useState(false);
  const [executed, setExecuted] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [executedCheck, setExecutedCheck] = useState("");
  const [selectedRowKeys, setSelectedRowKeys] = useState<Set<string>>(() => new Set());
  const [missingFields, setMissingFields] = useState<Set<string>>(() => new Set());

  const getCfg = useServerFn(getVehicleMasterGetConfig);
  const runApi = useServerFn(runSapApi);
  const cfgQuery = useQuery({
    queryKey: ["vehicle-master-get-config"],
    queryFn: () => getCfg(),
    staleTime: 10 * 60 * 1000,
  });

  const fetchMutation = useMutation({
    mutationFn: async (input: { configId: string; userName: string; plantValues: string[]; check: string }) =>
      runApi({
        data: {
          configId: input.configId,
          inputs: {
            get_data: {
              user_name: input.userName,
              plant: input.plantValues.map((plant) => ({ plant })),
              check: input.check,
            },
          },
        },
      }),
    onSuccess: (response, input) => {
      if (response?.ok === false) {
        setRows([]);
        toast.error(response.error || "Could not load vehicle master records.");
        return;
      }
      const isNewRecordFetch = input.check === "X";
      const fetched = extractRows(response?.data ?? response).map((row, index) => ({
        ...(isNewRecordFetch ? blankNewRecordZeros(row) : row),
        __vmRowKey: String(index),
      }));
      setRows(fetched);
      setSelectedRowKeys(new Set());
      if (fetched.length === 0) toast.info("No records returned for the selected plant.");
    },
    onError: (error) => {
      setRows([]);
      toast.error(error instanceof Error ? error.message : "Could not load vehicle master records.");
    },
  });

  const getF4Cfg = useServerFn(getVmF4Config);
  const f4CfgQuery = useQuery({
    queryKey: ["vm-f4-config"],
    queryFn: () => getF4Cfg(),
    staleTime: 10 * 60 * 1000,
  });
  const tonnageConfigId = f4CfgQuery.data?.configId ?? null;

  const columns = useMemo<CloudscapeColumn<Row>[]>(() => {
    const show = (value: unknown) =>
      value === null || value === undefined || String(value).trim() === "" ? "—" : String(value);
    const text = (id: string, header: string, minWidth = 140): CloudscapeColumn<Row> => ({
      id,
      header,
      minWidth,
      cell: (row) => show(row[id]),
    });
    const missingKey = (row: Row, field: string) => `${row.__vmRowKey}|${field}`;
    const invalid = (row: Row, field: string) => (missingFields.has(missingKey(row, field)) ? "border-destructive" : "");
    const updateRow = (row: Row, field: string, value: unknown) => {
      setRows((current) =>
        current.map((item) => (item.__vmRowKey === row.__vmRowKey ? { ...item, [field]: value } : item)),
      );
      if (String(value ?? "").trim() !== "") {
        setMissingFields((current) => {
          const k = missingKey(row, field);
          if (!current.has(k)) return current;
          const next = new Set(current);
          next.delete(k);
          return next;
        });
      }
    };
    const isNew = executedCheck === "X";
    const editable = (id: string, header: string, minWidth: number, numeric = false, always = true): CloudscapeColumn<Row> => ({
      id,
      header,
      minWidth,
      cell: (row) =>
        !always && !isNew ? show(row[id]) : (
          <Input
            value={String(row[id] ?? "")}
            onChange={(event) => updateRow(row, id, event.target.value)}
            inputMode={numeric ? "decimal" : undefined}
            className={`h-8 min-w-[120px] text-xs ${invalid(row, id)}`}
          />
        ),
    });
    return [
      isNew
        ? {
            id: "WERKS",
            header: "Plant",
            minWidth: 120,
            cell: (row) => (
              <PlantMultiSelect
                value={row.WERKS ? [String(row.WERKS)] : []}
                onChange={(v) => updateRow(row, "WERKS", v[v.length - 1] ?? "")}
                source="iwm-plant"
                placeholder="Select plant…"
                className={invalid(row, "WERKS")}
                single
              />
            ),
          }
        : text("WERKS", "Plant", 120),
      editable("VEHICLENO", "Vehicle Number", 160, false, false),
      editable("VEHICLECAP", "Material Qty - RTO-CAPACITY (in Tons)", 240, true),
      editable("NETWT", "Material Net Weight * 90%", 200, true),
      {
        id: "VEH_CAP",
        header: "Vehicle Tonnage",
        minWidth: 150,
        cell: (row) => (
          <CustomerSelect
            value={String(row.VEH_CAP ?? "")}
            onChange={(v) => updateRow(row, "VEH_CAP", v)}
            configId={tonnageConfigId}
            inputs={{ vehicle_ton: "" }}
            codeField="DOMVALUE_L"
            preserveOrder
            entityLabel="vehicle tonnage"
            placeholder="Select tonnage…"
            className={invalid(row, "VEH_CAP")}
            listClassName="max-h-64 overflow-y-auto [scrollbar-width:thin] [scrollbar-gutter:stable]"
          />
        ),
      },
      editable("VEH_TYPE", "Vehicle Type", 150),
      editable("TRANSPORT_NAME", "Transport Name", 200),
    ];
  }, [executedCheck, tonnageConfigId, missingFields]);


  const getSaveCfg = useServerFn(getVmSaveConfig);
  const [saving, setSaving] = useState(false);
  const getChangeCfg = useServerFn(getVmChangeConfig);
  const [changing, setChanging] = useState(false);
  const getDeleteCfg = useServerFn(getVmDeleteConfig);
  const [deleting, setDeleting] = useState(false);

  async function showSapResult(response: any, successTitle: string) {
    const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
    const payload = response?.data ?? response;
    const list: any[] = Array.isArray(payload)
      ? payload
      : payload && typeof payload === "object"
        ? Array.isArray(payload.DATA)
          ? payload.DATA
          : [payload]
        : [];
    const results = list
      .filter((x) => x && typeof x === "object" && (x.MESSAGE !== undefined || x.TYPE !== undefined))
      .map((x) => ({ ref: "", message: str(x.MESSAGE), ok: str(x.TYPE).trim().toUpperCase() === "S" }));
    if (results.length === 0) {
      const msg =
        (response?.ok === false && response?.error) || extractSapMessage(response) || "No response returned by SAP.";
      results.push({ ref: "", message: String(msg), ok: false });
    }
    const allOk = response?.ok !== false && results.every((r) => r.ok);
    await swalSapResponse({
      title: allOk ? successTitle : "SAP Response",
      results: results.length === 1 ? results : results.map((r, i) => ({ ...r, ref: String(i + 1) })),
      refLabel: "#",
    });
    return allOk;
  }

  async function save() {
    if (selectedRowKeys.size === 0 || saving) return;
    const positions = new Map(rows.map((r, i) => [r.__vmRowKey, i + 1]));
    const missing = findMissingVehicleFields(
      rows.filter((r) => selectedRowKeys.has(r.__vmRowKey)),
      (r) => String(r["__vmRowKey"]),
    ).map((entry) => ({ ...entry, position: positions.get(entry.rowKey) ?? entry.position }));
    if (missing.length > 0) {
      setMissingFields(new Set(missing.flatMap((m) => m.fields.map((f) => `${m.rowKey}|${f}`))));
      await swalSapResponse({
        title: "Required fields missing",
        refLabel: "#",
        results: missing.map((m) => ({ ref: "", message: describeMissingVehicleFields(m), ok: false })),
      });
      return;
    }
    setMissingFields(new Set());
    setSaving(true);
    try {
      const cfg = await getSaveCfg();
      if (!cfg.configId) {
        await swalSapResponse({
          results: [{ ref: "", message: "VM_SAVE_API is not configured or active.", ok: false }],
        });
        return;
      }
      const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
      const num = (v: unknown) => {
        const n = Number(str(v).trim());
        return Number.isFinite(n) ? n : 0;
      };
      const selected = rows.filter((r) => selectedRowKeys.has(r.__vmRowKey));
      const response: any = await runApi({
        data: {
          configId: cfg.configId,
          inputs: {
            user_name: cfg.userName,
            SAVE: selected.map((r) => ({
              WERKS: str(r.WERKS),
              VEHICLENO: str(r.VEHICLENO),
              VEHICLECAP: num(r.VEHICLECAP),
              NETWT: num(r.NETWT),
              VEH_CAP: str(r.VEH_CAP),
              VEH_TYPE: str(r.VEH_TYPE),
              TRANSPORT_NAME: str(r.TRANSPORT_NAME),
            })),
          },
        },
      });
      const allOk = await showSapResult(response, "Saved");
      if (allOk) execute();
    } catch (error) {
      await swalSapResponse({
        results: [{ ref: "", message: error instanceof Error ? error.message : String(error), ok: false }],
      });
    } finally {
      setSaving(false);
    }
  }
  async function change() {
    if (selectedRowKeys.size === 0 || changing) return;
    setChanging(true);
    try {
      const cfg = await getChangeCfg();
      if (!cfg.configId) {
        await swalSapResponse({
          results: [{ ref: "", message: "VM_CHANGE_API is not configured or active.", ok: false }],
        });
        return;
      }
      const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
      const num = (v: unknown) => {
        const n = Number(str(v).trim());
        return Number.isFinite(n) ? n : 0;
      };
      const selected = rows.filter((r) => selectedRowKeys.has(r.__vmRowKey));
      const response: any = await runApi({
        data: {
          configId: cfg.configId,
          inputs: {
            user_name: cfg.userName,
            modify: selected.map((r) => ({
              MANDT: str(r.MANDT),
              WERKS: str(r.WERKS),
              VEHICLENO: str(r.VEHICLENO),
              VEHICLECAP: num(r.VEHICLECAP),
              NETWT: num(r.NETWT),
              VEH_CAP: str(r.VEH_CAP),
              VEH_TYPE: str(r.VEH_TYPE),
              TRANSPORT_NAME: str(r.TRANSPORT_NAME),
            })),
          },
        },
      });
      const allOk = await showSapResult(response, "Changed");
      if (allOk) execute();
    } catch (error) {
      await swalSapResponse({
        results: [{ ref: "", message: error instanceof Error ? error.message : String(error), ok: false }],
      });
    } finally {
      setChanging(false);
    }
  }
  async function remove() {
    if (selectedRowKeys.size === 0 || deleting) return;
    setDeleting(true);
    try {
      const cfg = await getDeleteCfg();
      if (!cfg.configId) {
        await swalSapResponse({
          results: [{ ref: "", message: "VM_Delete_API is not configured or active.", ok: false }],
        });
        return;
      }
      const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
      const num = (v: unknown) => {
        const n = Number(str(v).trim());
        return Number.isFinite(n) ? n : 0;
      };
      const selected = rows.filter((r) => selectedRowKeys.has(r.__vmRowKey));
      const response: any = await runApi({
        data: {
          configId: cfg.configId,
          inputs: {
            user_name: cfg.userName,
            delete: selected.map((r) => ({
              MANDT: str(r.MANDT),
              WERKS: str(r.WERKS),
              VEHICLENO: str(r.VEHICLENO),
              VEHICLECAP: num(r.VEHICLECAP),
              NETWT: num(r.NETWT),
              VEH_CAP: str(r.VEH_CAP),
              VEH_TYPE: str(r.VEH_TYPE),
              TRANSPORT_NAME: str(r.TRANSPORT_NAME),
            })),
          },
        },
      });
      const allOk = await showSapResult(response, "Deleted");
      if (allOk) execute();
    } catch (error) {
      await swalSapResponse({
        results: [{ ref: "", message: error instanceof Error ? error.message : String(error), ok: false }],
      });
    } finally {
      setDeleting(false);
    }
  }


  useEffect(() => {
    setPlants((current) => {
      if (activePlants.length === 0) return [];
      const allowed = new Set(activePlants);
      const kept = current.filter((plant) => allowed.has(plant));
      return kept.length > 0 ? kept : activePlants;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlants.join(",")]);

  function execute() {
    if (plants.length === 0) {
      toast.error("Select at least one plant");
      return;
    }
    const configId = cfgQuery.data?.configId;
    if (!configId) {
      toast.error("SAP API config VM_GET_API is not configured or active.");
      return;
    }
    setExecuted(true);
    setExecutedCheck(newRecord ? "X" : "");
    setRows([]);
    setSelectedRowKeys(new Set());
    setMissingFields(new Set());
    fetchMutation.mutate({
      configId,
      userName: cfgQuery.data?.userName ?? "",
      plantValues: plants,
      check: newRecord ? "X" : " ",
    });
  }

  function reset() {
    setPlants([]);
    setNewRecord(false);
    setExecuted(false);
    setExecutedCheck("");
    setRows([]);
    setSelectedRowKeys(new Set());
    setMissingFields(new Set());
  }

  return (
    <div className="page-shell page-stack">
      <PageHeader
        eyebrow="IWM Approvals"
        title="Vehicle Master"
        subtitle="View vehicle master information for the selected plant."
      />

      <Card className="p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Filter className="h-3.5 w-3.5" /> SELECTION SCREEN
        </div>

        <div className="grid items-end gap-3 md:grid-cols-2 lg:grid-cols-[220px_auto_1fr]">
          <div className="space-y-1.5">
            <Label className="text-xs">
              Plant <span className="text-destructive">*</span>
            </Label>
            <PlantMultiSelect value={plants} onChange={setPlants} source="iwm-plant" />
          </div>
          <div className="flex items-center gap-2 pb-1.5">
            <Checkbox
              id="vm-new-record"
              checked={newRecord}
              onCheckedChange={(checked) => setNewRecord(checked === true)}
            />
            <Label htmlFor="vm-new-record" className="text-xs">
              New Record
            </Label>
          </div>

          <div className="flex justify-self-end gap-2">
            <Button size="sm" onClick={execute} disabled={plants.length === 0 || cfgQuery.isLoading || fetchMutation.isPending}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Execute
            </Button>
            <Button variant="ghost" size="sm" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {executed && (
        <CloudscapeApprovalTable
          title="Vehicle Master"
          countLabel={fetchMutation.isPending ? "Loading…" : `(${rows.length})`}
          rows={rows}
          loading={fetchMutation.isPending}
          rowKey={(row) => row.__vmRowKey}
          showSelect
          selectedKeys={selectedRowKeys}
          onSelectionChange={setSelectedRowKeys}
          headerExtras={
            executedCheck === "X" ? (
              <Button size="sm" onClick={save} disabled={selectedRowKeys.size === 0 || saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            ) : (
              <>
                <Button size="sm" variant="success" onClick={change} disabled={selectedRowKeys.size === 0 || changing}>
                  {changing ? "Changing…" : "Change"}
                </Button>
                <Button size="sm" variant="destructive" onClick={remove} disabled={selectedRowKeys.size === 0 || deleting}>
                  {deleting ? "Deleting…" : "Delete"}
                </Button>
              </>
            )
          }
          emptyMessage="No vehicle master records were returned for the selected plant."
          columns={columns}
        />
      )}
    </div>
  );
}