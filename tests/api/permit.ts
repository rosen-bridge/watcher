import { blake2b } from 'blakejs';
import { expect } from 'chai';
import express from 'express';
import sinon from 'sinon';
import request from 'supertest';
import permitRouter from '../../src/api/permit';
import { Transaction } from '../../src/api/Transaction';
import { getConfig } from '../../src/config/config';
import { TokensConfig } from '../../src/config/tokensConfig';
import { HttpStatus } from '../../src/constants';
import { ApiError } from '../../src/errors/apiErrors';
import { uint8ArrayToHex } from '../../src/utils/utils';

const SAMPLE_HEADER_VALUE = 'sample-watcher-fixture-input';
const SAMPLE_HEADER_DIGEST = uint8ArrayToHex(
  blake2b(SAMPLE_HEADER_VALUE, undefined, 32)
);

const app = express();
app.use(express.json());
app.use('/permit', permitRouter);

describe('Permit API error response forwarding', () => {
  beforeEach(() => {
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_HEADER_DIGEST);
  });

  afterEach(() => {
    sinon.restore();
  });

  /**
   * @target permitRouter should return HTTP 400 promptly on ApiValidationError
   * for POST /permit and POST /permit/return
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * @scenario
   * - send POST /permit and POST /permit/return with missing count and non-string count
   * @expected
   * - all requests finish promptly with HTTP 400 instead of hanging
   */
  it('should return HTTP 400 promptly on ApiValidationError for POST /permit and POST /permit/return', async () => {
    for (const route of ['/permit', '/permit/return']) {
      for (const payload of [{}, { count: '' }, { count: 1 }]) {
        const res = await request(app)
          .post(route)
          .set('Api-Key', SAMPLE_HEADER_VALUE)
          .send(payload);
        expect(res.status).to.equal(400);
      }
    }
  });

  /**
   * @target permitRouter should forward thrown ApiError responses for
   * POST /permit and POST /permit/return
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - TokensConfig
   * - Transaction
   * @scenario
   * - stub TokensConfig.getInstance and Transaction.getInstance so getPermit
   *   and returnPermit reject with ApiError
   * - send valid count payloads to POST /permit and POST /permit/return
   * @expected
   * - both routes respond promptly with the thrown ApiError status code
   */
  it('should forward thrown ApiError responses for POST /permit and POST /permit/return', async () => {
    sinon.stub(TokensConfig, 'getInstance').returns({
      getTokenMap: () => ({
        unwrapAmount: (_id: string, amount: bigint) => ({ amount }),
      }),
    } as unknown as TokensConfig);
    sinon.stub(Transaction, 'getInstance').returns({
      getPermit: sinon
        .stub()
        .rejects(new ApiError('permit locked', HttpStatus.BAD_REQUEST)),
      returnPermit: sinon
        .stub()
        .rejects(new ApiError('no permit', HttpStatus.BAD_REQUEST)),
    } as unknown as Transaction);

    const createRes = await request(app)
      .post('/permit')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '2' });
    expect(createRes.status).to.equal(400);

    const returnRes = await request(app)
      .post('/permit/return')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '2' });
    expect(returnRes.status).to.equal(400);
  });

  /**
   * @target permitRouter should return HTTP 500 for unexpected non-ApiError
   * errors on POST /permit and POST /permit/return
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - TokensConfig
   * - Transaction
   * @scenario
   * - stub TokensConfig.getInstance and Transaction.getInstance so getPermit
   *   and returnPermit reject with a plain Error
   * - send valid count payloads to POST /permit and POST /permit/return
   * @expected
   * - both routes respond with HTTP 500
   */
  it('should return HTTP 500 for unexpected non-ApiError errors on POST /permit and POST /permit/return', async () => {
    sinon.stub(TokensConfig, 'getInstance').returns({
      getTokenMap: () => ({
        unwrapAmount: (_id: string, amount: bigint) => ({ amount }),
      }),
    } as unknown as TokensConfig);
    sinon.stub(Transaction, 'getInstance').returns({
      getPermit: sinon.stub().rejects(new Error('unexpected failure')),
      returnPermit: sinon.stub().rejects(new Error('unexpected failure')),
    } as unknown as Transaction);

    const createRes = await request(app)
      .post('/permit')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '2' });
    expect(createRes.status).to.equal(500);

    const returnRes = await request(app)
      .post('/permit/return')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '2' });
    expect(returnRes.status).to.equal(500);
  });
});
