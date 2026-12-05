---
'@rosen-bridge/watcher': patch
---

Deduplicate overlapping commitment queries in `CommitmentRedeem.job` by `identifier` and await `resetTxStatus` in `Queue.processUnConfirmedTx`
