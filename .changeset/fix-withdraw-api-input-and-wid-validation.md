---
'@rosen-bridge/watcher': patch
---

Validate `POST /withdraw` request payloads (accepting both positive safe integer JSON numbers used by Watcher UI and positive integer strings for `tokens.*.amount`) and reject requests attempting to withdraw `Transaction.watcherWID` with HTTP 400
