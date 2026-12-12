---
'@rosen-bridge/watcher': patch
---

Await `resetTxStatus` in `Queue.processUnConfirmedTx` so invalid-transaction database updates complete before the queue job resolves
