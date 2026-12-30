# Add login user ID to Price Master Reject

## Requested change
Update only `PMUA_REJECT_API` to send the signed-in SAP user ID as top-level `user_name` alongside the existing lowercase `reject` array:

```json
{
  "user_name": "<signed-in SAP user ID>",
  "reject": ["existing selected row objects"]
}
```
The uploaded sample identifies the required structure; the actual request will contain row objects and valid JSON, not a hardcoded sample user.

## Confirmed current state
- The Reject payload builder currently returns only `reject`.
- The Reject server function already requires sign-in but does not read the signed-in SAP user ID for its payload.
- SAP API Settings currently has 57 Reject request fields and no top-level `user_name` mapping.
- Approve already sends top-level `user_name`; leave that behavior unchanged.

## Implementation
1. Read `profiles.sap_user_id` for the authenticated caller in the Reject handler, using the same approach as Approve. Stop before calling SAP if the signed-in SAP user cannot be determined.
2. Pass that ID to the existing Reject payload builder and add `user_name` beside `reject`. Preserve all selected row fields, values, casing, order and remarks.
3. Add only the required top-level `user_name` request mapping to `PMUA_REJECT_API` in SAP API Settings. Preserve existing mappings, endpoint, HTTP method, credentials and connection behavior.
4. Run `scripts/generate-sap-sync.py` to regenerate both `scripts/sync-sap-config.sql` and `scripts/check-sap-config.sql`. Review the complete diff to ensure only the requested mapping and its expected counts change.
5. Update focused tests to check dynamic login IDs, top-level placement, preserved row values, and unchanged Approve behavior. Run tests and check reported build errors. Verify the saved SAP setting without submitting a real rejection.

## Preserved behavior
No changes to UI, selection, filters, pagination, SAP response handling, Approve, or existing rejection logic beyond adding the requested login identity and preventing a request without that identity.

## Deployment
Quality and Production need the updated app and regenerated sync script applied separately. No remote deployment or real SAP Reject request is included.
