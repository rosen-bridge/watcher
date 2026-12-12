---
'@rosen-bridge/watcher': patch
---

Call `sendApiError` outside `if (!(e instanceof ApiError))` in `POST /permit` and `POST /permit/return` so `ApiError` and `ApiValidationError` responses are sent promptly instead of hanging
