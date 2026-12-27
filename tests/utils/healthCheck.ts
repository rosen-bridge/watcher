import http from 'http';
import { AddressInfo } from 'net';
import { expect } from 'chai';
import * as wasm from 'ergo-lib-wasm-nodejs';

import { Transaction } from '../../src/api/Transaction';
import { getConfig } from '../../src/config/config';
import { ErgoNetworkType } from '@rosen-bridge/scanner-interfaces';
import { initWatcherDB } from '../../src/init';
import { CreateScanner } from '../../src/utils/scanner';
import { HealthCheckSingleton } from '../../src/utils/healthCheck';
import { loadDataBase } from '../database/watcherDatabase';

describe('HealthCheckSingleton', () => {
  const firstWid = 'aa'.repeat(32);
  const secondWid = 'bb'.repeat(32);
  const rwtPerCommitment = 3000n;
  let server: http.Server;
  let nodeUrl: string;
  let scannerType: ErgoNetworkType;
  let permits: Record<string, number> = {};
  let healthCheck: HealthCheckSingleton;

  const permitBoxes = () =>
    Object.entries(permits).map(([wid, amount]) => ({
      address: getConfig().rosen.watcherPermitAddress,
      spentTransactionId: null,
      assets: [{ tokenId: getConfig().rosen.RWTId, amount }],
      additionalRegisters: {
        R4: wasm.Constant.from_byte_array(
          Buffer.from(wid, 'hex')
        ).encode_to_base16(),
      },
    }));

  /**
   * runs the same steps as one round of the health check job for permits
   */
  const permitDescription = async () => {
    if (healthCheck.checkIfPermitCheckExists(rwtPerCommitment))
      healthCheck.updatePermitHealthCheck(rwtPerCommitment);
    await healthCheck['healthCheck'].updateParam('permit');
    const all = (await healthCheck['healthCheck'].getHealthStatus()).filter(
      (param) => param.id === 'permit'
    );
    return all.map((param) => param.description);
  };

  const available = (count: number) => [
    `Checks if the watcher has sufficient permits for reporting. Currently has ${count} available report permit.`,
  ];

  before(async () => {
    const ORM = await loadDataBase();
    await CreateScanner.init();
    initWatcherDB(ORM.DB);
    server = http.createServer((req, res) => {
      const offset = new URL(req.url!, 'http://x').searchParams.get('offset');
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(Number(offset) === 0 ? permitBoxes() : []));
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve)
    );
    nodeUrl = getConfig().general.nodeUrl;
    scannerType = getConfig().general.scannerType;
    getConfig().general.nodeUrl = `http://127.0.0.1:${
      (server.address() as AddressInfo).port
    }`;
    getConfig().general.scannerType = ErgoNetworkType.Node;
  });

  beforeEach(() => {
    HealthCheckSingleton['instance'] = undefined;
    healthCheck = HealthCheckSingleton.getInstance();
    permits = {};
    Transaction.watcherWID = '';
  });

  after(() => {
    getConfig().general.nodeUrl = nodeUrl;
    getConfig().general.scannerType = scannerType;
    HealthCheckSingleton['instance'] = undefined;
    Transaction.watcherWID = '';
    server.close();
  });

  describe('checkIfPermitCheckExists', () => {
    /**
     * @target should not register the permit check when watcher has no WID
     */
    it('should not register the permit check when watcher has no WID', async () => {
      expect(healthCheck.checkIfPermitCheckExists(rwtPerCommitment)).to.be
        .false;
      expect(await permitDescription()).to.eql([]);
    });

    /**
     * @target should count permits of the WID on the first lock
     */
    it('should count permits of the WID on the first lock', async () => {
      await permitDescription();
      Transaction.watcherWID = firstWid;
      permits = { [firstWid]: 24000 };
      expect(await permitDescription()).to.eql(available(8));
    });

    /**
     * @target should count permits of the new WID after unlock and lock
     */
    it('should count permits of the new WID after unlock and lock', async () => {
      Transaction.watcherWID = firstWid;
      permits = { [firstWid]: 24000 };
      expect(await permitDescription()).to.eql(available(8));

      Transaction.watcherWID = '';
      permits = {};
      expect(await permitDescription()).to.eql(available(0));

      Transaction.watcherWID = secondWid;
      permits = { [secondWid]: 21000 };
      expect(await permitDescription()).to.eql(available(7));
    });

    /**
     * @target should keep the same check object while the WID is unchanged
     */
    it('should keep the same check object while the WID is unchanged', async () => {
      Transaction.watcherWID = firstWid;
      permits = { [firstWid]: 24000 };
      await permitDescription();
      const param = healthCheck['permitHealthCheckParam'];
      permits = { [firstWid]: 21000 };
      expect(await permitDescription()).to.eql(available(7));
      expect(healthCheck['permitHealthCheckParam']).to.equal(param);
    });
  });
});
