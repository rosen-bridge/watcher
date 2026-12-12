import { blake2b } from 'blakejs';
import { expect } from 'chai';
import express from 'express';
import sinon from 'sinon';
import request from 'supertest';
import { healthRouter } from '../../src/api/healthCheck';
import { getConfig } from '../../src/config/config';
import { HealthCheckSingleton } from '../../src/utils/healthCheck';
import { uint8ArrayToHex } from '../../src/utils/utils';

const SAMPLE_HEADER_VALUE = 'sample-watcher-fixture-input';
const SAMPLE_HEADER_DIGEST = uint8ArrayToHex(
  blake2b(SAMPLE_HEADER_VALUE, undefined, 32)
);

const app = express();
app.use(express.json());
app.use('/health', healthRouter);

describe('Health check router authentication', () => {
  beforeEach(() => {
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_HEADER_DIGEST);
  });

  afterEach(() => {
    sinon.restore();
  });

  /**
   * @target healthRouter should reject unauthenticated PUT /health/parameter/:paramName
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - HealthCheckSingleton
   * @scenario
   * - stub getConfig().general.apiKeyHash and HealthCheckSingleton.getInstance
   * - send PUT /health/parameter/ergo without Api-Key and with an invalid Api-Key
   * @expected
   * - both requests return HTTP 403
   * - HealthCheckSingleton.getInstance is never invoked
   */
  it('should reject unauthenticated PUT /health/parameter/:paramName', async () => {
    const getInstanceStub = sinon.stub(HealthCheckSingleton, 'getInstance');

    const noKeyRes = await request(app).put('/health/parameter/ergo');
    expect(noKeyRes.status).to.equal(403);

    const wrongKeyRes = await request(app)
      .put('/health/parameter/ergo')
      .set('Api-Key', 'mismatch-fixture-input');
    expect(wrongKeyRes.status).to.equal(403);

    expect(getInstanceStub.called).to.be.false;
  });

  /**
   * @target healthRouter should allow authenticated PUT /health/parameter/:paramName
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - HealthCheckSingleton
   * @scenario
   * - stub getConfig().general.apiKeyHash
   * - stub HealthCheckSingleton.getInstance with updateParam and getParamStatus
   * - send PUT /health/parameter/ergo with valid Api-Key
   * @expected
   * - request returns HTTP 200 with updated parameter payload
   * - updateParam and getParamStatus are called with 'ergo'
   */
  it('should allow authenticated PUT /health/parameter/:paramName', async () => {
    const updateParam = sinon.stub().resolves();
    const getParamStatus = sinon
      .stub()
      .resolves({ id: 'ergo', status: 'Healthy' });
    sinon.stub(HealthCheckSingleton, 'getInstance').returns({
      updateParam,
      getParamStatus,
    } as unknown as HealthCheckSingleton);

    const res = await request(app)
      .put('/health/parameter/ergo')
      .set('Api-Key', SAMPLE_HEADER_VALUE);
    expect(res.status).to.equal(200);
    expect(res.body).to.deep.equal({ id: 'ergo', status: 'Healthy' });
    expect(updateParam.calledOnceWith('ergo')).to.be.true;
    expect(getParamStatus.calledOnceWith('ergo')).to.be.true;
  });

  /**
   * @target healthRouter should keep GET /health/status accessible without Api-Key
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * - HealthCheckSingleton
   * @scenario
   * - stub HealthCheckSingleton.getInstance with getStatus
   * - send GET /health/status without Api-Key header
   * @expected
   * - request returns HTTP 200 with health status payload
   */
  it('should keep GET /health/status accessible without Api-Key', async () => {
    const getStatus = sinon
      .stub()
      .resolves([{ id: 'ergo', status: 'Healthy' }]);
    sinon.stub(HealthCheckSingleton, 'getInstance').returns({
      getStatus,
    } as unknown as HealthCheckSingleton);

    const res = await request(app).get('/health/status');
    expect(res.status).to.equal(200);
    expect(res.body).to.deep.equal([{ id: 'ergo', status: 'Healthy' }]);
  });
});
