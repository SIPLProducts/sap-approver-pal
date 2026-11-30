# Vehicle Tonnage dropdown: vertical scrollbar

## What changes
- The Vehicle Tonnage list on Vehicle Master gets a fixed height (about 8 values visible) with an always-visible vertical scrollbar, so users can scroll with the mouse wheel, touchpad or by dragging the bar.
- Look, search, API call (`VM_f4_API`) and selection stay exactly as they are.
- Customer pickers on this and other screens are not affected.

## Technical details
- `src/components/sap/customer-select.tsx`: add optional `listClassName?: string` prop, merged into the existing `CommandList` className (default unchanged). Also stop wheel events from bubbling out of the list (`onWheel={e => e.stopPropagation()}`) so the table behind it doesn't swallow scrolling.
- `src/routes/_authenticated/imw.vehicle-master.tsx`: pass `listClassName="max-h-64 overflow-y-auto [scrollbar-width:thin] [scrollbar-gutter:stable]"` only on the Vehicle Tonnage `CustomerSelect`.
- Verify in the browser that the list scrolls and a value can still be picked.
