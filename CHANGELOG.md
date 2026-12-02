# @rosen-bridge/watcher

## 6.4.1

### Patch Changes

- Patch the `@rosen-bridge/rosen-extractor` to fix Handshake lock address detection

## 6.4.0

### Minor Changes

- Add `firo.electrumx.useTls` config to toggle between SSL and plain TCP ElectrumX connections (defaults to `true`, preserving current behavior)
- Add `initialization.permit` and `initialization.commitment` config to enable initial sync for the permit and commitment extractors, alongside the existing `initialization.eventTrigger` (all disabled by default)
- Add `initialization.maxParallelRequests` to cap concurrent requests in initial sync of permit and commitment extractors
- Integrate Handshake watcher
- Add `blockCleanup.isActiveForErgoChain` and `blockCleanup.isActiveForNonErgoChains` config to enable periodic pruning of old scanned blocks

### Patch Changes

- Patch ethers package to ignore transactions with invalid `authorizationList`
- Update dependencies
  - @rosen-bridge/abstract-observation-extractor@3.0.0
  - @rosen-bridge/abstract-scanner@4.1.0
  - @rosen-bridge/address-extractor@7.1.1
  - @rosen-bridge/bitcoin-observation-extractor@9.0.0
  - @rosen-bridge/bitcoin-runes-observation-extractor@4.0.0
  - @rosen-bridge/bitcoin-scanner@2.0.2
  - @rosen-bridge/cardano-observation-extractor@4.0.0
  - @rosen-bridge/cardano-scanner@3.0.2
  - @rosen-bridge/ergo-observation-extractor@2.0.8
  - @rosen-bridge/ergo-scanner@2.0.2
  - @rosen-bridge/evm-observation-extractor@8.0.0
  - @rosen-bridge/evm-scanner@2.0.2
  - @rosen-bridge/firo-observation-extractor@1.1.6
  - @rosen-bridge/firo-scanner@1.0.2
  - @rosen-bridge/handshake-observation-extractor@2.0.0
  - @rosen-bridge/handshake-scanner@1.0.3
  - @rosen-bridge/watcher-data-extractor@16.1.0

## 6.3.2

### Patch Changes

- Change RSN token on binance, ethereum and cardano
- Fix forked tx validation

## 6.3.1

### Patch Changes

- Fix node-config issue for parsing yaml/yml files

## 6.3.0

### Minor Changes

- Integrate Firo
- Improve the size of Docker image:

  - improve GA for using cache while building the image
  - improve Docker build to use cache as much as possible and do not store unneeded files in the image
  - Add `|| true` for husky in prepare to work with `NODE_ENV=production` set before `npm ci`

- add format, serviceName, createSymlink and symlinkName options for log in config, file type

### Patch Changes

- Integrate and initialize the `AddressManager` which is required in the new version of Rosen extractor packages (used in all observation extractors)
- Fix forked tx validation
- Update dependencies
  - @rosen-bridge/abstract-observation-extractor@1.0.10
  - @rosen-bridge/abstract-scanner@2.0.3
  - @rosen-bridge/address-codec@2.1.0
  - @rosen-bridge/address-extractor@7.0.8
  - @rosen-bridge/asset-check@6.2.2
  - @rosen-bridge/bitcoin-observation-extractor@8.0.5
  - @rosen-bridge/bitcoin-runes-observation-extractor@3.0.6
  - @rosen-bridge/bitcoin-scanner@1.1.3
  - @rosen-bridge/cardano-observation-extractor@3.0.6
  - @rosen-bridge/cardano-scanner@2.2.0
  - @rosen-bridge/ergo-observation-extractor@2.0.5
  - @rosen-bridge/ergo-scanner@1.1.3
  - @rosen-bridge/evm-observation-extractor@7.0.5
  - @rosen-bridge/evm-scanner@1.1.3
  - @rosen-bridge/extended-typeorm@1.1.0
  - @rosen-bridge/minimum-fee@4.0.1
  - @rosen-bridge/node-sync-check@3.0.3
  - @rosen-bridge/permit-check@3.0.4
  - @rosen-bridge/scanner-interfaces@1.0.0
  - @rosen-bridge/tokens@6.0.2
  - @rosen-bridge/watcher-data-extractor@13.0.10
  - @rosen-bridge/wid-check@3.0.3
  - @rosen-bridge/winston-logger@3.1.0
  - @rosen-clients/rate-limited-axios@2.0.1

## 6.2.2

### Patch Changes

- Fix cardano scanner and extractor to prevent events with failed transactions

## 6.2.1

### Patch Changes

- Fix bug where pagination was ignored in Unisat network used by the `BitcoinRunesObservationExtractor`

## 6.2.0

### Minor Changes

- Update contract version to v7.0.0

## 6.1.1

### Patch Changes

- Fix ergo address extractor initialization configuration

## 6.1.0

### Minor Changes

- Include ergo token ID in events and observations API responses
- Refactor error handling to use thrown domain errors
- Change `observation.validThreshold` unit from block count to time duration

### Patch Changes

- Fix contract config to use full file path instead of directory
- Remove custom parser module and use JSONBigInt directly
- Sort input boxes to spend oldest first
- Update RosenConfig to support new contracts config format
- Fix commitment validation to prevent redemption of commitments created before the trigger box
- Fix observation status not timing out after exceeding the validity threshold

## 6.0.2

### Patch Changes

- Support new tokens
  - USE
  - NIGHT

## 6.0.1

### Patch Changes

- Remove ergo node sync health parameter
- Remove observation confirmation default value and fix height query
- Use scanner interval in scanner sync check parameter

## 6.0.0

### Major Changes

- Update to node 20.11.0

### Minor Changes

- Integrate Bitcoin Runes
- Add ValidErgoAddress api for Ergo address validation
- Update scanner-sync health parameter
- Add minBoxValue to general info api
- Add contract and service version as context extension to all transactions
- Terminate the watcher process if the database cannot be initialized or migrated
- Use @rosen-bridge/extended-typeorm/bootstrap to set up the project
- Replace json-bigint with @rosen-bridge/json-bigint
- Add `storeRawData` option to observation data extraction

### Patch Changes

- Udpate winston package patch
- Replace rosen-bridge/operation with @rosen-bridge/cli in .github/workflows
- Fix observation amount validation condition
- Update dependencies
  - @rosen-bridge/abstract-observation-extractor@0.2.3
  - @rosen-bridge/abstract-scanner@0.2.3
  - @rosen-bridge/address-extractor@6.3.0
  - @rosen-bridge/asset-check@6.0.0
  - @rosen-bridge/bitcoin-observation-extractor@6.4.1
  - @rosen-bridge/bitcoin-runes-observation-extractor@1.1.1
  - @rosen-bridge/bitcoin-scanner@0.2.3
  - @rosen-bridge/callback-logger@1.0.1
  - @rosen-bridge/cardano-observation-extractor@1.1.1
  - @rosen-bridge/cardano-scanner@1.0.1
  - @rosen-bridge/discord-notification@1.0.0
  - @rosen-bridge/ergo-observation-extractor@0.3.1
  - @rosen-bridge/ergo-scanner@0.1.4
  - @rosen-bridge/evm-observation-extractor@5.4.1
  - @rosen-bridge/evm-scanner@0.1.4
  - @rosen-bridge/extended-typeorm@1.0.1
  - @rosen-bridge/health-check@8.0.0
  - @rosen-bridge/log-level-check@3.0.0
  - @rosen-bridge/minimum-fee@3.1.0
  - @rosen-bridge/node-sync-check@3.0.0
  - @rosen-bridge/permit-check@3.0.0
  - @rosen-bridge/scanner-sync-check@8.1.0
  - @rosen-bridge/tokens@4.0.1
  - @rosen-bridge/watcher-data-extractor@12.3.0
  - @rosen-bridge/wid-check@3.0.0
  - @rosen-bridge/winston-logger@2.0.1
  - @rosen-clients/rate-limited-axios@1.1.0

## 5.0.0

### Major Changes

- Update tokens package to v3

### Minor Changes

- Integrate Doge network
- Add log level health parameters
- Update scanner to support multiple connectors for each network

### Patch Changes

- Fix wrong multiplication of healthCheck.logs.duration config
- Update health parameters
- Fix ergo scanner height in commitment redeem job
- Update winston logger and remove its patched issue
- Dependency updates for watcher service
- Fix ethers version to 6.13.2 to resolve binance scanner bug

## 4.1.3

### Patch Changes

- Support new tokens
  - PALM
  - SOCKZ

## 4.1.2

### Patch Changes

- Fix evm observation extractor bug

## 4.1.1

### Patch Changes

- Patch @rosen-bridge/rosen-extractor to improve EVM extractor speed
- Add event trigger initialization config and turn it off by default
- Patch @rosen-bridge/abstract-extractor initialization to be stateful and resilient to network issues
- Patch @rosen-bridge/scanner-sync-check to return proper message when there is no block in database

## 4.1.0

### Minor Changes

- Integrate binance

### Patch Changes

- Add environment variables for bitcoin rpc connection
- Use @rosen-bridge/extended-typeorm to prevent db transaction conflicts
- Fix commitment redeem job bug
- Fix required commitment count to match with the smart contract computations

## 4.0.3

### Patch Changes

- Patch JS floating error in BitcoinRpcRosenExtractor

## 4.0.2

### Patch Changes

- Fix redeem job to redeem the invalid commitment after the reward transaction

## 4.0.1

### Patch Changes

- Add eRSN token info to assets and revenue apis
- Update logger structure

## 4.0.0

### Major Changes

- Support contract and tokensMap version and update info controller for version configs
- Update watcher regarding to decimal drop refactor

### Minor Changes

- Add warn level to logger health parameter and tune the thresholds
- Add ethereum health check parameters
- Integrate Ethereum network

### Patch Changes

- Update scanner packages
- Always check ergo node sync status as a health parameter
- Log current watcher version
- Update significant decimal for tokens that are already stored in db
- Fix watcher network switch in scanner init

## 3.2.2

### Patch Changes

- Fix ogmios parallel connections issue
- Fix issue in health check health history cleanup threshold value

## 3.2.1

### Patch Changes

- Fix ergo scanner sync health check height query

## 3.2.0

### Minor Changes

- Add notification and its configurations to health check
- Update Node version to 18
- Update health check APIs regarding to latest changes
- Add eRSN support and periodic reward collection
- Update APIs with respect to eRSN addition

### Patch Changes

- Fix warn log in reward collection when there is no eRSN tokens available
- Stabilize ogmios connection by adding connection close handler
- Update ogmios client and schema

## 3.1.1

### Patch Changes

- Fix initialization spend info
- Updated dependencies:
  - @rosen-bridge/scanner
  - @rosen-bridge/address-extractor
  - @rosen-bridge/bitcoin-esplora-scanner
  - @rosen-bridge/bitcoin-rpc-scanner
  - @rosen-bridge/bitcoin-observation-extractor
  - @rosen-bridge/watcher-data-extractor

## 3.1.0

### Minor Changes

- Add authentication for bitcoin rpc
- Add random id to bitcoin rpc requests

### Patch Changes

- Update koios default url to v1
- Add fee constraints at observation validation
- Use authentication for bitcoin rpc health-check
- Updated dependencies:
  - @rosen-bridge/scanner
  - @rosen-bridge/address-extractor
  - @rosen-bridge/bitcoin-esplora-scanner
  - @rosen-bridge/bitcoin-rpc-scanner
  - @rosen-bridge/bitcoin-observation-extractor
  - @rosen-bridge/watcher-data-extractor

## 3.0.0

### Major Changes

- Update minimum-fee to v1

### Minor Changes

- Upgrade health check package to latest
- Add bitcoin network
- Integrate rpc scanner for bitcoin network

### Patch Changes

- Update typeorm version to 0.3.20
- Update minimum-fee and health-check packages

## 2.1.0

### Minor Changes

- Support Raspberry Pi from version 3 and above

## 2.0.2

### Patch Changes

- fix unlock api response schema
- add salt to the apiKey to prevent precomputed hash attacks
- solve mocha test coverage hanging problem

## 2.0.1

### Patch Changes

- Update scanner sync critical threshold and limit the watcher not to work with scanner `Broken` status.
- Fix `commitmentTimeoutConfirmation` in default config
- Use the repo box value instead of min box value in lock and unlock transactions

## 2.0.0

### Major Changes

- update watcher according to contract v3

### Patch Changes

- add version to /info api
