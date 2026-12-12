import { blake2b } from 'blakejs';
import { expect } from 'chai';
import express from 'express';
import sinon from 'sinon';
import request from 'supertest';
import { Transaction } from '../../src/api/Transaction';
import withdrawRouter from '../../src/api/withdraw';
import { getConfig } from '../../src/config/config';
import { ERGO_NATIVE_ASSET } from '../../src/config/constants';
import { uint8ArrayToHex } from '../../src/utils/utils';

const SAMPLE_HEADER_VALUE = 'sample-watcher-fixture-input';
const SAMPLE_HEADER_DIGEST = uint8ArrayToHex(
  blake2b(SAMPLE_HEADER_VALUE, undefined, 32)
);
const SAMPLE_ADDRESS = '9h4gxtzV1f8oeujQUA5jeny1mCUCWKrCWrFUJv6mgxsmp5RxGb9';
const SAMPLE_WID =
  '72eadf8bef7d2597cda26de0fb673616b44a66a3adc7ab57c6cfcac6a68ef639';
const SAMPLE_TOKEN =
  '1111111111111111111111111111111111111111111111111111111111111111';

const app = express();
app.use(express.json());
app.use('/withdraw', withdrawRouter);

describe('Withdraw API validation and WID guard', () => {
  beforeEach(() => {
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_HEADER_DIGEST);
  });

  afterEach(() => {
    sinon.restore();
  });

  /**
   * @target withdrawRouter should reject malformed withdraw payloads with HTTP 400
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - Transaction
   * @scenario
   * - send POST /withdraw with empty body, missing address, empty tokens array,
   *   missing tokenId, missing amount, and invalid numeric or string amounts
   *   (0, -1, 1.5, "0", "-5", "1.5", Number.MAX_SAFE_INTEGER + 1, "abc", true, {})
   * @expected
   * - all invalid payloads return HTTP 400 and Transaction.getInstance is not called
   */
  it('should reject malformed withdraw payloads with HTTP 400', async () => {
    const getInstanceStub = sinon.stub(Transaction, 'getInstance');
    const invalidPayloads: Array<Record<string, unknown>> = [
      {},
      { tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: '1000000' }] },
      { address: SAMPLE_ADDRESS, tokens: [] },
      { address: SAMPLE_ADDRESS, tokens: [{ amount: '1000000' }] },
      { address: SAMPLE_ADDRESS, tokens: [{ tokenId: ERGO_NATIVE_ASSET }] },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: 0 }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: -1 }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: 1.5 }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [
          {
            tokenId: ERGO_NATIVE_ASSET,
            amount: Number.MAX_SAFE_INTEGER + 1,
          },
        ],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: '0' }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: '-5' }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: '1.5' }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: 'abc' }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: '' }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: true }],
      },
      {
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: ERGO_NATIVE_ASSET, amount: {} }],
      },
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app)
        .post('/withdraw')
        .set('Api-Key', SAMPLE_HEADER_VALUE)
        .send(payload);
      expect(res.status, `payload=${JSON.stringify(payload)}`).to.equal(400);
    }
    expect(getInstanceStub.called).to.be.false;
  });

  /**
   * @target withdrawRouter should reject withdrawing the watcher WID token
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - Transaction
   * @scenario
   * - stub Transaction.watcherWID to SAMPLE_WID
   * - send POST /withdraw requesting SAMPLE_WID alone and alongside another token
   * @expected
   * - both requests return HTTP 400 and Transaction.getInstance is not called
   */
  it('should reject withdrawing the watcher WID token', async () => {
    sinon.stub(Transaction, 'watcherWID').value(SAMPLE_WID);
    const getInstanceStub = sinon.stub(Transaction, 'getInstance');

    const widOnlyRes = await request(app)
      .post('/withdraw')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({
        address: SAMPLE_ADDRESS,
        tokens: [{ tokenId: SAMPLE_WID, amount: 1 }],
      });
    expect(widOnlyRes.status).to.equal(400);

    const widMixedRes = await request(app)
      .post('/withdraw')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({
        address: SAMPLE_ADDRESS,
        tokens: [
          { tokenId: SAMPLE_TOKEN, amount: '5' },
          { tokenId: SAMPLE_WID, amount: '1' },
        ],
      });
    expect(widMixedRes.status).to.equal(400);
    expect(getInstanceStub.called).to.be.false;
  });

  /**
   * @target withdrawRouter should accept valid non-WID withdraw requests with
   * positive safe integer numbers and positive integer strings
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - Transaction
   * @scenario
   * - stub Transaction.watcherWID and Transaction.getInstance().withdrawFromWallet
   * - send POST /withdraw with Watcher UI JSON number amounts (1000000000, 42)
   *   and again with string amounts ("1000000000", "42")
   * @expected
   * - both requests return HTTP 200 with txId and status OK
   * - withdrawFromWallet receives parsed bigint amounts and destination address
   */
  it('should accept valid non-WID withdraw requests with positive safe integer numbers and positive integer strings', async () => {
    sinon.stub(Transaction, 'watcherWID').value(SAMPLE_WID);
    const withdrawFromWallet = sinon.stub().resolves('withdraw-tx-id');
    sinon.stub(Transaction, 'getInstance').returns({
      withdrawFromWallet,
    } as unknown as Transaction);

    const numericRes = await request(app)
      .post('/withdraw')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({
        address: SAMPLE_ADDRESS,
        tokens: [
          { tokenId: ERGO_NATIVE_ASSET, amount: 1000000000 },
          { tokenId: SAMPLE_TOKEN, amount: 42 },
        ],
      });

    expect(numericRes.status).to.equal(200);
    expect(numericRes.body).to.deep.equal({
      txId: 'withdraw-tx-id',
      status: 'OK',
    });
    expect(
      withdrawFromWallet.firstCall.calledWithExactly(
        {
          nanoErgs: 1000000000n,
          tokens: [{ tokenId: SAMPLE_TOKEN, amount: 42n }],
        },
        SAMPLE_ADDRESS
      )
    ).to.be.true;

    const stringRes = await request(app)
      .post('/withdraw')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({
        address: SAMPLE_ADDRESS,
        tokens: [
          { tokenId: ERGO_NATIVE_ASSET, amount: '1000000000' },
          { tokenId: SAMPLE_TOKEN, amount: '42' },
        ],
      });

    expect(stringRes.status).to.equal(200);
    expect(stringRes.body).to.deep.equal({
      txId: 'withdraw-tx-id',
      status: 'OK',
    });
    expect(
      withdrawFromWallet.secondCall.calledWithExactly(
        {
          nanoErgs: 1000000000n,
          tokens: [{ tokenId: SAMPLE_TOKEN, amount: 42n }],
        },
        SAMPLE_ADDRESS
      )
    ).to.be.true;
  });
});
