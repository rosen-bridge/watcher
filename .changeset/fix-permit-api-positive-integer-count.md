---
'@rosen-bridge/watcher': patch
---

Validate that `count` on `POST /permit` and `POST /permit/return` is a positive integer string matching `/^0*[1-9]\d*$/` (accepting leading-zero positive strings while rejecting zero, negative, decimal, non-numeric, and non-string values)
