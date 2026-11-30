# Vehicle Tonnage F4: keep SAP's original order

## Cause (confirmed)
The shared F4 dropdown sorts every list it receives alphabetically by code before showing it. That is why the Vehicle Tonnage values from VM_f4_API appear in a different order than SAP returns them.

## Change
- Add an optional "keep original order" setting to the shared F4 dropdown. When it's on, the list is shown in the exact order SAP returned it, with no sorting.
- Turn it on only for the Vehicle Tonnage column on the Vehicle Master screen.
- Every other F4 dropdown keeps its current alphabetical order.
- The API call, payload, selection, search box, scrollbar and design stay unchanged.

## Technical details
- `src/components/sap/customer-select.tsx`: add a `preserveOrder?: boolean` prop to `CustomerSelect`, and pass it to the response parser. Skip the final `.sort(...)` when it's true. The Map already keeps insertion order. Blank or duplicate values are still skipped as they are now, so the values themselves are not modified.
- `src/routes/_authenticated/imw.vehicle-master.tsx`: pass `preserveOrder` on the Vehicle Tonnage `CustomerSelect`.
