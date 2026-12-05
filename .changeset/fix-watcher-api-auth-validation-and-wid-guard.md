---
'@rosen-bridge/watcher': patch
---

Fix swallowed `ApiValidationError` responses and require positive counts in `/permit`, validate `/withdraw` payloads and block `watcherWID` withdrawal, protect `PUT /health/parameter/:paramName` with `authenticateKey`, use constant-time API key comparison, and check `widToken` in `createChangeBox`
