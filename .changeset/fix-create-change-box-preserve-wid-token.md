---
'@rosen-bridge/watcher': patch
---

Include unconsumed `widToken` balances in `ErgoUtils.createChangeBox`'s zero-change conservation check so `ChangeBoxCreationError` is thrown instead of silently returning `null`
