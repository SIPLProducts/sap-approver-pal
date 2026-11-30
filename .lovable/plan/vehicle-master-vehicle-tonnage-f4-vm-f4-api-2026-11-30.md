# Vehicle Master – Vehicle Tonnage F4 (VM_f4_API)

## What changes
- In the Vehicle Master results table, the Vehicle Tonnage cell becomes an F4 picker (same look and search as the existing Customer F4 popup) in both New Record and normal mode, since the column is editable in both today.
- Opening the picker calls `VM_f4_API` with `{ "vehicle_ton": "" }`.
- The popup lists the returned `DOMVALUE_L` values; picking one fills that row's Vehicle Tonnage. One value per row.
- Save, Change and Delete keep sending VEH_CAP exactly as now, just with the picked value.
- Nothing else on the screen or in other screens changes.

## Technical details
- Add `getVmF4Config` to `src/lib/sap/customer.functions.ts` (looks up `VM_f4_API`, same shape as `getVehicleMasterGetConfig`).
- In `imw.vehicle-master.tsx`, render the VEH_CAP cell with the existing `CustomerSelect` component, passing `configId` from that config, `inputs={{ vehicle_ton: "" }}`, `codeField="DOMVALUE_L"`, `entityLabel="vehicle tonnage"`; `onChange` calls the existing `updateRow(row, "VEH_CAP", v)`. Column id, header and width unchanged.
- `VM_f4_API` is saved in SAP API Settings as GET. If SAP rejects the body on GET, it should be switched to POST there (and the sync scripts regenerated); verify on first test.
