---
'@rosen-bridge/watcher': patch
---

Cascade `observation_status_entity` deletes and set `tx_entity.observationId` to `NULL` when an `observation_entity` row is deleted during a reorg, and guard `Queue.verifyTx` when `tx.observation` is absent
