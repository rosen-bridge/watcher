---
'@rosen-bridge/watcher': patch
---

Use constant-time comparison (`crypto.timingSafeEqual`) for API key digest verification and reject empty or malformed `apiKeyHash` configurations cleanly
