# Provide the latest SAP configuration sync files

1. Copy the current project’s `scripts/sync-sap-config.sql` unchanged into Files for download (1,240,985 bytes).
2. Include its matching `scripts/check-sap-config.sql` (12,469 bytes), which checks the expected 111 API definitions without changing data.
3. Provide both download attachments and the Quality-server command for running the sync with `ON_ERROR_STOP=1`.

No app code or database will be changed, and no command will be run on Quality. This delivers the latest files currently present in this project, without regenerating them.

The sync also includes tenants, custom roles, role permissions, and approval strategies. Its header states that environment-specific connection URLs and SAP credentials are excluded.
