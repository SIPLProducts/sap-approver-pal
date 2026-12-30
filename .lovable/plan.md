# Price Master Approve login user ID

## Requested result
`PMUA_APPROVE_API` sends the logged-in SAP user ID as top-level `user_name`, alongside the existing `Approve` array. Preserve all existing screen behavior, row fields, API integration and approval logic.

```json
{
  "user_name": "<logged-in SAP user ID>",
  "Approve": ["<existing selected SAP rows>"]
}
```

## Confirmed current state
- The approval handler already reads `profiles.sap_user_id` for the authenticated user and passes it to the Approve payload builder. It stops if that ID is missing.
- The payload builder already returns `user_name` alongside `Approve`, preserving existing row handling.
- Current Lovable Cloud SAP API Settings already contain the required `user_name` request field for `PMUA_APPROVE_API`, with source `column`.
- Existing tests cover top-level placement and preservation of row fields.
- The uploaded sample omits a comma after `SARVIINFO`; the application constructs valid JSON rather than copying the sample text.

## Plan
1. Run the focused approval payload tests to verify the existing implementation, including top-level `user_name` and unchanged selected row values.
2. Check that the paired deployment scripts contain the same Approve request mapping. If they differ, regenerate both together through `scripts/generate-sap-sync.py`; do not hand-edit either output.
3. Make no application or SAP settings changes if verification passes. Correct only a confirmed discrepancy within this request.
4. Report verification results and distinguish the current project from Quality and Production, which cannot be verified from this database. Those environments need the current application version and matching settings sync if they still run older versions.

## Technical scope and verification
- Keep the SAP login ID dynamic; never hard-code `SARVIINFO`.
- Do not change Reject, Execute, API URLs, permissions, table design, or existing approval behavior.
- Do not send a real SAP Approve request for testing.
- If code changes are necessary, verify the latest build check and rerun the focused tests before completion.
