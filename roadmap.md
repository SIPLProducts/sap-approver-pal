- [x] Vehicle Master Approvals: VEHICLECAP and NETWT explicitly retain complete single-line values; five focused tests pass and the actual table with application styles passes browser checks at 1280px, 1154px, and 600px without SAP writes.
- [ ] Verify Vehicle Master Approvals through signed-in Execute with live SAP responses — blocked: no app account matches the requesting user; the isolated table was verified, not the authenticated Execute flow.
- [x] Price Master Update: native date inputs for Manifest From/To and Valid From/To, preserving DD-MM-YYYY update values (focused conversion tests pass).
- [x] Vehicle Master Approvals: display VEHICLECAP and NETWT exactly as returned, including trailing zeroes (raw-value and direct table-rendering tests pass).
- [ ] Signed-in browser verification with simulated SAP responses — blocked: the test mock decodes as undefined; no real SAP Update/Approve/Reject was sent.
# Task roadmap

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
