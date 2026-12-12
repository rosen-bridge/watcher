---
'@rosen-bridge/watcher': minor
---

Require `authenticateKey` middleware (`Api-Key` header) on `PUT /health/parameter/:paramName` while keeping read-only `GET` health routes unchanged.

Compatibility / Rollout Order: The official `rosen-bridge/ui` Watcher UI currently calls `PUT /health/parameter/:paramName` without an `Api-Key` header (and does not clear the `"checking"` card state on `403`), and `guard-service` currently leaves the same route unauthenticated. Coordinate or update `rosen-bridge/ui` to send `Api-Key` and clear `"checking"` on error before releasing this change.
