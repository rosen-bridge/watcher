import { blake2b } from 'blakejs';
import { expect } from 'chai';
import express, { Request, RequestHandler, Response } from 'express';
import { validationResult } from 'express-validator';
import sinon from 'sinon';
import request from 'supertest';
import permitRouter from '../../src/api/permit';
import { Transaction } from '../../src/api/Transaction';
import { getConfig } from '../../src/config/config';
import { TokensConfig } from '../../src/config/tokensConfig';
import { HttpStatus } from '../../src/constants';
import { uint8ArrayToHex } from '../../src/utils/utils';

const SAMPLE_HEADER_VALUE = 'sample-watcher-fixture-input';
const SAMPLE_HEADER_DIGEST = uint8ArrayToHex(
  blake2b(SAMPLE_HEADER_VALUE, undefined, 32)
);

interface RouterRouteLayer {
  handle: RequestHandler;
}

interface RouterStackLayer {
  route?: {
    path?: string;
    stack: RouterRouteLayer[];
  };
}

/**
 * Mount the exact pre-handler middleware chain (authenticateKey + express-validator)
 * attached to a route on permitRouter in front of a lightweight validationResult
 * responder so invalid payloads can be tested independently of catch-block fixes.
 */
const buildValidationHarness = (routePath: '' | '/return') => {
  const stack = (permitRouter as unknown as { stack: RouterStackLayer[] })
    .stack;
  const layer = stack.find((item) => item.route?.path === routePath);
  if (!layer?.route) {
    throw new Error(`Permit route "${routePath}" not found`);
  }
  const middlewares = layer.route.stack
    .slice(0, -1)
    .map((entry) => entry.handle);
  const harness = express();
  harness.use(express.json());
  harness.post('/validate', ...middlewares, (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(HttpStatus.BAD_REQUEST).json({ errors: errors.array() });
      return;
    }
    res.status(HttpStatus.OK).json({ ok: true });
  });
  return harness;
};

const INVALID_COUNT_PAYLOADS: Array<Record<string, unknown>> = [
  {},
  { count: '' },
  { count: '0' },
  { count: '000' },
  { count: '-5' },
  { count: '1.5' },
  { count: 'abc' },
  { count: ' 1' },
  { count: '1 ' },
  { count: 1 },
  { count: 0 },
  { count: null },
];

const permitApp = express();
permitApp.use(express.json());
permitApp.use('/permit', permitRouter);

describe('Permit API positive integer count validation', () => {
  beforeEach(() => {
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_HEADER_DIGEST);
  });

  afterEach(() => {
    sinon.restore();
  });

  /**
   * @target permitRouter should reject non-positive, non-integer, and non-string
   * counts on POST /permit
   * @dependencies
   * - express
   * - express-validator
   * - supertest
   * - getConfig
   * @scenario
   * - mount the exact POST /permit pre-handler middleware stack
   * - send missing, empty, "0", "000", "-5", "1.5", "abc", padded, numeric, and null counts
   * @expected
   * - every invalid payload fails validation with HTTP 400
   */
  it('should reject non-positive, non-integer, and non-string counts on POST /permit', async () => {
    const harness = buildValidationHarness('');
    for (const payload of INVALID_COUNT_PAYLOADS) {
      const res = await request(harness)
        .post('/validate')
        .set('Api-Key', SAMPLE_HEADER_VALUE)
        .send(payload);
      expect(res.status, `payload=${JSON.stringify(payload)}`).to.equal(400);
    }
  });

  /**
   * @target permitRouter should reject non-positive, non-integer, and non-string
   * counts on POST /permit/return
   * @dependencies
   * - express
   * - express-validator
   * - supertest
   * - getConfig
   * @scenario
   * - mount the exact POST /permit/return pre-handler middleware stack
   * - send the identical invalid matrix including numeric non-string count values
   * @expected
   * - every invalid payload fails validation with HTTP 400
   */
  it('should reject non-positive, non-integer, and non-string counts on POST /permit/return', async () => {
    const harness = buildValidationHarness('/return');
    for (const payload of INVALID_COUNT_PAYLOADS) {
      const res = await request(harness)
        .post('/validate')
        .set('Api-Key', SAMPLE_HEADER_VALUE)
        .send(payload);
      expect(res.status, `payload=${JSON.stringify(payload)}`).to.equal(400);
    }
  });

  /**
   * @target permitRouter should accept positive integer counts including leading
   * zeros on POST /permit
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - TokensConfig
   * - Transaction
   * @scenario
   * - stub TokensConfig and Transaction.getInstance().getPermit
   * - send POST /permit with count "2" and leading-zero count "01000"
   * @expected
   * - both requests return HTTP 200 with txId and pass 2n and 1000n to getPermit
   */
  it('should accept positive integer counts including leading zeros on POST /permit', async () => {
    const getPermit = sinon
      .stub()
      .resolves({ status: HttpStatus.OK, response: 'permit-tx-id' });
    sinon.stub(TokensConfig, 'getInstance').returns({
      getTokenMap: () => ({
        unwrapAmount: (_id: string, amount: bigint) => ({ amount }),
      }),
    } as unknown as TokensConfig);
    sinon.stub(Transaction, 'getInstance').returns({
      getPermit,
    } as unknown as Transaction);

    const resStandard = await request(permitApp)
      .post('/permit')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '2' });
    expect(resStandard.status).to.equal(200);
    expect(resStandard.body).to.deep.equal({ txId: 'permit-tx-id' });
    expect(getPermit.firstCall.args).to.deep.equal([2n]);

    const resLeadingZero = await request(permitApp)
      .post('/permit')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '01000' });
    expect(resLeadingZero.status).to.equal(200);
    expect(resLeadingZero.body).to.deep.equal({ txId: 'permit-tx-id' });
    expect(getPermit.secondCall.args).to.deep.equal([1000n]);
  });

  /**
   * @target permitRouter should accept positive integer counts including leading
   * zeros on POST /permit/return
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - TokensConfig
   * - Transaction
   * @scenario
   * - stub TokensConfig and Transaction.getInstance().returnPermit
   * - send POST /permit/return with count "2" and leading-zero count "01000"
   * @expected
   * - both requests return HTTP 200 with txId and pass 2n and 1000n to returnPermit
   */
  it('should accept positive integer counts including leading zeros on POST /permit/return', async () => {
    const returnPermit = sinon
      .stub()
      .resolves({ status: HttpStatus.OK, response: 'return-tx-id' });
    sinon.stub(TokensConfig, 'getInstance').returns({
      getTokenMap: () => ({
        unwrapAmount: (_id: string, amount: bigint) => ({ amount }),
      }),
    } as unknown as TokensConfig);
    sinon.stub(Transaction, 'getInstance').returns({
      returnPermit,
    } as unknown as Transaction);

    const resStandard = await request(permitApp)
      .post('/permit/return')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '2' });
    expect(resStandard.status).to.equal(200);
    expect(resStandard.body).to.deep.equal({ txId: 'return-tx-id' });
    expect(returnPermit.firstCall.args).to.deep.equal([2n]);

    const resLeadingZero = await request(permitApp)
      .post('/permit/return')
      .set('Api-Key', SAMPLE_HEADER_VALUE)
      .send({ count: '01000' });
    expect(resLeadingZero.status).to.equal(200);
    expect(resLeadingZero.body).to.deep.equal({ txId: 'return-tx-id' });
    expect(returnPermit.secondCall.args).to.deep.equal([1000n]);
  });
});
