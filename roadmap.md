- [x] Vehicle Master Approvals: VEHICLECAP and NETWT values left-aligned under their headers (decimal and whole values no longer sit on opposite sides). Signed-in read-only Execute for plant 3601 verified all 26 rows on both pages at 1280px and 1154px; seven focused tests pass.
- [x] Vehicle Master Approvals: explicit nowrap on both quantity headers and cells, with 300px/230px minimum widths. Signed-in read-only Execute verified all 26 live SAP rows across both pages at 1280px and 1154px: no wrapping, clipping within cells, or overlap; five focused tests pass.
- [x] Verify Vehicle Master Approvals through signed-in Execute with live SAP responses — restored the preview account, selected plant 3601, and exercised Execute without Approve/Reject.
- [x] Price Master Update: native date inputs for Manifest From/To and Valid From/To, preserving DD-MM-YYYY update values (focused conversion tests pass).
- [x] Vehicle Master Approvals: display complete received VEHICLECAP and NETWT without table rounding; string precision tests pass.
- [ ] Confirm original SAP numeric literal precision — blocked: live Execute returns numeric 23.89/22, and original SAP text is only available on the external middleware host. No parser or approval payload changes made without confirming the raw values. The plan named the wrong parsing location: generic calls use middleware/server.js, not sap.functions.ts.
- [ ] Signed-in browser verification with simulated SAP responses — blocked: the test mock decodes as undefined; no real SAP Update/Approve/Reject was sent.
# Task roadmap

- [x] Send the authenticated SAP user ID as update.user_name in every Price Master Update request; only that live SAP mapping changed. Both scripts regenerated and full diff reviewed: they also capture pre-existing imported Price Master Execute/Update mappings. All 49 focused tests pass, including two users and two rows through direct/raw transport and missing/failed profile lookup; build OK. No real SAP Update sent; Quality/Production still need app deployment and settings sync.

- [x] Add signed-in SAP user_id to Price Master Update Execute in Display/Update; preserve all existing fields, verify the seventh request mapping and regenerate matching scripts with only that mapping/count diff. All 41 focused tests pass, including actual handler requests with mocked direct/raw middleware transport; build OK and code review clean. No live SAP request sent; Quality/Production still require application deployment and settings sync.

- [x] Left-align Average Selling Rate Approvals AVG_RATE header and all rows with singleLine and 180px minimum width. Reverified on 2026-12-30: current presentation already satisfies the request, so no redundant app edits. Read-only Execute for plant 3601 returned one live row, aligned correctly at 1280px and 1154px. All 30 fixture rows, including decimals, commas and a long value, pass across two page-sized sets at 1280px, 1154px and 390px; four shared-table tests pass. No Approve/Reject submitted; published-site version not checked.

- [x] Add signed-in SAP user_name to PMUA_REJECT_API; saved mapping verified, matching sync/check scripts regenerated with only the Reject mapping/count changes, and 19 focused payload tests pass. No real SAP Reject request sent; Quality/Production require deployment and sync.

- [x] Add signed-in SAP user_name to PMUA_APPROVE_API only; SAP API Settings verified, matching sync/check scripts regenerated with only this mapping change, and 18 focused tests pass. No real SAP Approve request sent; Quality/Production still require deployment and sync.

- [x] Distance Master Approvals: Distance values on one line in the same position (left-aligned, no decimal right-shift); "Remark" header renamed to "Remarks" in both Distance Master and Distance Master Approvals. Verified live with plant 3601: headers show Remarks, Distance cells 27 / 50 / 104.2 / 145.2 all start at the same x with nowrap.
- [x] Signed-in preview checks now work: restore the session, then set the `app.sessionActive` sessionStorage marker and a fresh `app.lastActivity` before opening a screen, and pick a plant in the F4 before Execute.

- [x] Require every field on selected Vehicle Master New Record rows before Save; show per-row messages, highlight empty cells, skip the Save API (4 tests pass).
- [ ] Verify the Save validation in the signed-in screen — blocked: the restored preview session redirects to login.

- [x] Move the Remark column immediately after Approver in Distance Master Approvals and keep Distance values on a single line.
- [ ] Verify the new column order and single-line Distance in the signed-in screen — blocked: the restored preview session redirects to login.

- [x] Add REMARK to Distance Master Approvals results, Approve/Reject payloads, and SAP API Settings; regenerate sync/check scripts and verify focused tests (7 tests pass; build OK).
- [ ] Verify Distance Master Approvals Remark against live SAP results — blocked: requires a signed-in SAP session and safe approval test records; no real Approve/Reject requests were submitted.

- [x] Add editable REMARK to Distance Master results, Save/Change payloads, and SAP API Settings; regenerate sync/check scripts and verify focused tests.
- [ ] Verify Distance Master Remark against live SAP results — blocked: the restored signed-in preview session redirects to login; three payload tests pass and typecheck is OK.

- [x] Add AVG_SELL, FIN_RATE, and CHECK_90 to both Price Master Approve/Reject payloads and SAP request mappings; regenerate sync/check scripts and run focused tests (19 tests pass; six mappings verified; build OK).
- [ ] Verify prepared approval requests through the signed-in screen without changing real SAP records — blocked: restored signed-in session redirects to login.

- [x] Add AVG_SELL, FIN_RATE, and read-only CHECK_90 immediately after Price in Price Master Update Approvals, reusing the existing response flag helper without changing API contracts.
- [ ] Verify the approvals columns and flag states against live SAP results — blocked: restored signed-in session redirects to login; eight display/payload tests pass and app build is OK.

- [x] Add AVG_SELL, FIN_RATE, and CHECK_90 to Price Master Update payload and SAP request mappings; regenerate sync/check scripts and verify tests.
- [ ] Verify the extended Update payload against live SAP — blocked: restored authorized session redirects to sign-in; eight payload/display tests pass and settings verified.

- [x] Match Execute button icon and spacing on Average Selling Rate and Financial Year Base Rate to Transportation Exception Billing; verify Approvals already matches.
- [x] Add Price Master AVG_SELL, FIN_RATE, and read-only CHECK_90 response columns with flag tests.
- [x] Add the three IMW_PMU_FETCH_API response mappings and regenerate both SAP sync/check scripts.
- [ ] Verify the table with live SAP data in Display/Update modes — blocked: restored authorized session returns to sign-in; flag tests and saved response settings verified.

- [x] Vehicle Master New Record: Material Qty / Net Weight start empty instead of 0
- [x] Price Master Update mode: Inclusive, Lumsum, Manifest Qty editable
- [ ] Live check of both changes on screen (needs signed-in session + SAP)

- [x] Price Master Update Approvals: PREV_PRICE, STD_PRICE, PERCENT, CURR_PERCT, TYPE, APPROVE_BY columns + keys in PMUA_APPROVE_API / PMUA_REJECT_API payloads and settings
- [ ] Live check with SAP data (needs signed-in session; no real Approve/Reject sent)
