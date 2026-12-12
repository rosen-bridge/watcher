import crypto from 'node:crypto';
import { blake2b } from 'blakejs';
import { expect } from 'chai';
import express from 'express';
import sinon from 'sinon';
import request from 'supertest';
import { authenticateKey } from '../../src/api/authentication';
import { getConfig } from '../../src/config/config';
import { uint8ArrayToBase64, uint8ArrayToHex } from '../../src/utils/utils';

const SAMPLE_HEADER_VALUE = 'sample-watcher-fixture-input';
const SAMPLE_UNSALTED_DIGEST = uint8ArrayToHex(
  blake2b(SAMPLE_HEADER_VALUE, undefined, 32)
);
const SAMPLE_SALT_BYTES = Buffer.from('fixture-salt-16b', 'utf8');
const SAMPLE_SALT_B64 = SAMPLE_SALT_BYTES.toString('base64');
const SAMPLE_SALTED_DIGEST = `$${SAMPLE_SALT_B64}$${uint8ArrayToBase64(
  blake2b(
    Buffer.concat([SAMPLE_SALT_BYTES, Buffer.from(SAMPLE_HEADER_VALUE)]),
    undefined,
    32
  )
)}`;

const app = express();
app.get('/protected', authenticateKey, (_req, res) => {
  res.status(200).json({ ok: true });
});

describe('API key authentication', () => {
  afterEach(() => {
    sinon.restore();
  });

  /**
   * @target authenticateKey should verify unsalted API key digests via
   * crypto.timingSafeEqual
   * @dependencies
   * - express
   * - supertest
   * - blakejs
   * - getConfig
   * - crypto.timingSafeEqual
   * @scenario
   * - stub getConfig().general.apiKeyHash with an unsalted blake2b hex digest
   * - spy on crypto.timingSafeEqual
   * - send requests with valid key, wrong key, missing header, and short config hash
   * @expected
   * - valid key returns HTTP 200 and invokes crypto.timingSafeEqual
   * - wrong key returns HTTP 403 and invokes crypto.timingSafeEqual
   * - missing header and length-mismatched config hash return HTTP 403 without invoking crypto.timingSafeEqual
   */
  it('should verify unsalted API key digests via crypto.timingSafeEqual', async () => {
    const timingSpy = sinon.spy(crypto, 'timingSafeEqual');
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_UNSALTED_DIGEST);

    const okRes = await request(app)
      .get('/protected')
      .set('Api-Key', SAMPLE_HEADER_VALUE);
    expect(okRes.status).to.equal(200);
    expect(timingSpy.callCount).to.equal(1);

    const wrongRes = await request(app)
      .get('/protected')
      .set('Api-Key', 'wrong-fixture-input');
    expect(wrongRes.status).to.equal(403);
    expect(timingSpy.callCount).to.equal(2);

    const missingRes = await request(app).get('/protected');
    expect(missingRes.status).to.equal(403);
    expect(timingSpy.callCount).to.equal(2);

    sinon.stub(getConfig().general, 'apiKeyHash').value('deadbeef');
    const lengthMismatchRes = await request(app)
      .get('/protected')
      .set('Api-Key', SAMPLE_HEADER_VALUE);
    expect(lengthMismatchRes.status).to.equal(403);
    expect(timingSpy.callCount).to.equal(2);
  });

  /**
   * @target authenticateKey should verify salted API key digests via
   * crypto.timingSafeEqual
   * @dependencies
   * - express
   * - supertest
   * - blakejs
   * - getConfig
   * - crypto.timingSafeEqual
   * @scenario
   * - stub getConfig().general.apiKeyHash with a salted $base64salt$base64hash string
   * - spy on crypto.timingSafeEqual
   * - send requests with valid and invalid Api-Key headers
   * @expected
   * - valid key returns HTTP 200 and invokes crypto.timingSafeEqual
   * - invalid key returns HTTP 403 and invokes crypto.timingSafeEqual
   */
  it('should verify salted API key digests via crypto.timingSafeEqual', async () => {
    const timingSpy = sinon.spy(crypto, 'timingSafeEqual');
    sinon.stub(getConfig().general, 'apiKeyHash').value(SAMPLE_SALTED_DIGEST);

    const okRes = await request(app)
      .get('/protected')
      .set('Api-Key', SAMPLE_HEADER_VALUE);
    expect(okRes.status).to.equal(200);
    expect(timingSpy.callCount).to.equal(1);

    const wrongRes = await request(app)
      .get('/protected')
      .set('Api-Key', 'wrong-fixture-input');
    expect(wrongRes.status).to.equal(403);
    expect(timingSpy.callCount).to.equal(2);
  });

  /**
   * @target authenticateKey should reject empty, malformed, and invalid-base64-salt
   * apiKeyHash configurations with HTTP 403
   * @dependencies
   * - express
   * - supertest
   * - getConfig
   * @scenario
   * - configure apiKeyHash as empty string, malformed $ segments, non-empty leading
   *   segment, and invalid base64 salt values ($b$hash, $!!!$hash)
   * - send requests with an Api-Key header
   * @expected
   * - all requests return HTTP 403 without throwing HTTP 500 errors
   */
  it('should reject empty, malformed, and invalid-base64-salt apiKeyHash configurations with HTTP 403', async () => {
    for (const badHash of [
      '',
      '$onlytwo',
      'a$b$c$d',
      'prefix$salt$hash',
      '$salt$',
      '$$hash',
      '$b$hash',
      '$!!!$hash',
    ]) {
      sinon.restore();
      sinon.stub(getConfig().general, 'apiKeyHash').value(badHash);
      const res = await request(app)
        .get('/protected')
        .set('Api-Key', SAMPLE_HEADER_VALUE);
      expect(res.status).to.equal(403);
    }
  });
});
