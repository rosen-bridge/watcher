import { blake2b } from 'blakejs';
import { expect } from 'chai';
import express from 'express';
import sinon from 'sinon';
import request from 'supertest';
import { healthRouter } from '../../src/api/healthCheck';
import permitRouter from '../../src/api/permit';
import { Transaction } from '../../src/api/Transaction';
import withdrawRouter from '../../src/api/withdraw';
import { getConfig } from '../../src/config/config';
import { uint8ArrayToHex } from '../../src/utils/utils';

const SAMPLE_HEADER_VALUE = 'sample-watcher-fixture-input';
const SAMPLE_HEADER_DIGEST = uint8ArrayToHex(
  blake2b(SAMPLE_HEADER_VALUE, undefined, 32)
);

const app = express();
app.use(express.json());
app.use('/permit', permitRouter);
app.use('/withdraw', withdrawRouter);
app.use('/health', healthRouter);

describe('Watcher API auth and validation hardening', () => {
  beforeEach(() => {
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_HEADER_DIGEST);
  });

  afterEach(() => {
    sinon.restore();
  });

  /**
   * @target POST /permit and POST /permit/return should return 400 instead of
   * hanging when validation fails or count is non-positive
   * @dependencies
   * - express
   * @scenario
   * - send POST /permit with missing count and count "0"
   * - send POST /permit/return with count "-5"
   * @expected
   * - all requests return HTTP 400 promptly
   */
  it('should return 400 on invalid or non-positive permit counts', async () => {
    const missingRes = await request(app)
      .post('/permit')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({});
    expect(missingRes.status).to.equal(400);

    const zeroRes = await request(app)
      .post('/permit')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '0' });
    expect(zeroRes.status).to.equal(400);

    const returnNegRes = await request(app)
      .post('/permit/return')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '-5' });
    expect(returnNegRes.status).to.equal(400);
  });

  /**
   * @target PUT /health/parameter/:paramName should require API key authentication
   * @dependencies
   * - express
   * @scenario
   * - send PUT /health/parameter/ergo without Api-Key and with wrong Api-Key
   * @expected
   * - requests return HTTP 403
   */
  it('should reject unauthenticated PUT /health/parameter/:paramName', async () => {
    const noKeyRes = await request(app).put('/health/parameter/ergo');
    expect(noKeyRes.status).to.equal(403);

    const wrongKeyRes = await request(app)
      .put('/health/parameter/ergo')
      .set('Api-Key', 'mismatch-fixture-input');
    expect(wrongKeyRes.status).to.equal(403);
  });

  /**
   * @target POST /withdraw should validate request schema and refuse withdrawing
   * the watcher WID token
   * @dependencies
   * - express
   * - Transaction
   * @scenario
   * - send POST /withdraw with empty payload
   * - send POST /withdraw requesting Transaction.watcherWID
   * @expected
   * - both requests return HTTP 400
   */
  it('should validate withdraw payload and reject withdrawing watcherWID', async () => {
    const invalidRes = await request(app)
      .post('/withdraw')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({});
    expect(invalidRes.status).to.equal(400);

    const wid =
      '72eadf8bef7d2597cda26de0fb673616b44a66a3adc7ab57c6cfcac6a68ef639';
    sinon.stub(Transaction, 'watcherWID').value(wid);
    const widRes = await request(app)
      .post('/withdraw')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({
        address: '9h4gxtzV1f8oeujQUA5jeny1mCUCWKrCWrFUJv6mgxsmp5RxGb9',
        tokens: [{ tokenId: wid, amount: '1' }],
      });
    expect(widRes.status).to.equal(400);
  });
});
