import { expect } from 'chai';
import config from 'config';
import fs from 'fs';
import os from 'os';
import path from 'path';
import sinon from 'sinon';

import { chainDecoders, chainValidators } from '@rosen-bridge/address-codec';
import { AddressManager } from '@rosen-bridge/address-manager';

import { DecredConfig } from '../../src/config/config';
import * as Constants from '../../src/config/constants';

describe('DecredConfig', () => {
  afterEach(() => {
    sinon.restore();
  });

  const stubConfigMap = (values: Record<string, unknown>) => {
    sinon.stub(config, 'has').callsFake((key: string) => key in values);
    sinon.stub(config, 'get').callsFake((key: string) => values[key]);
  };

  /**
   * @target DecredConfig should parse single-object dcrdata configuration
   * @dependencies
   * - config
   * @scenario
   * - stub decred config with type 'dcrdata' and single endpoint object
   * - instantiate DecredConfig for decred network
   * @expected
   * - dcrdata array contains the single normalized endpoint
   */
  it('should parse single-object dcrdata configuration', () => {
    stubConfigMap({
      'decred.type': Constants.DCRDATA_TYPE,
      'decred.initial.height': 900000,
      'decred.interval': 180,
      'decred.dcrdata': { url: 'https://data.dcr.pw', timeout: 10 },
    });

    const decredConfig = new DecredConfig(Constants.DECRED_CHAIN_NAME);
    expect(decredConfig.initialHeight).to.equal(900000);
    expect(decredConfig.interval).to.equal(180);
    expect(decredConfig.dcrdata).to.deep.equal([
      { url: 'https://data.dcr.pw', timeout: 10 },
    ]);
    expect(decredConfig.rpc).to.be.undefined;
  });

  /**
   * @target DecredConfig should parse multi-endpoint dcrdata array configuration
   * @dependencies
   * - config
   * @scenario
   * - stub decred config with type 'dcrdata' and two endpoint objects
   * - instantiate DecredConfig for decred network
   * @expected
   * - dcrdata array preserves both endpoints in order
   */
  it('should parse multi-endpoint dcrdata array configuration', () => {
    stubConfigMap({
      'decred.type': Constants.DCRDATA_TYPE,
      'decred.initial.height': 900000,
      'decred.interval': 180,
      'decred.dcrdata': [
        { url: 'https://data.dcr.pw', timeout: 10 },
        { url: 'https://dcrdata.decred.org', timeout: 15 },
      ],
    });

    const decredConfig = new DecredConfig(Constants.DECRED_CHAIN_NAME);
    expect(decredConfig.dcrdata).to.deep.equal([
      { url: 'https://data.dcr.pw', timeout: 10 },
      { url: 'https://dcrdata.decred.org', timeout: 15 },
    ]);
  });

  /**
   * @target DecredConfig should accept inline PEM and file-path TLS certs for RPC endpoints
   * @dependencies
   * - config
   * - fs
   * @scenario
   * - write a temporary PEM certificate file in os.tmpdir()
   * - stub decred.rpc with one inline PEM endpoint and one file-path cert endpoint
   * - instantiate DecredConfig for decred network
   * @expected
   * - both endpoints resolve caCert to PEM text
   */
  it('should accept inline PEM and file-path TLS certs for RPC endpoints', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'watcher-dcr-cert-'));
    const certPath = path.join(tmpDir, 'rpc.cert');
    const inlinePem =
      '-----BEGIN CERTIFICATE-----\nINLINE_PEM\n-----END CERTIFICATE-----\n';
    const filePem =
      '-----BEGIN CERTIFICATE-----\nFILE_PEM\n-----END CERTIFICATE-----\n';
    try {
      fs.writeFileSync(certPath, filePem, 'utf8');
      stubConfigMap({
        'decred.type': Constants.RPC_TYPE,
        'decred.initial.height': 900000,
        'decred.interval': 180,
        'decred.rpc': [
          {
            url: 'https://127.0.0.1:9109',
            timeout: 10,
            username: 'rpcuser',
            password: 'rpcpassword',
            cert: inlinePem,
          },
          {
            url: 'https://127.0.0.1:19109',
            timeout: 12,
            cert: certPath,
          },
        ],
      });

      const decredConfig = new DecredConfig(Constants.DECRED_CHAIN_NAME);
      expect(decredConfig.rpc).to.deep.equal([
        {
          url: 'https://127.0.0.1:9109',
          timeout: 10,
          username: 'rpcuser',
          password: 'rpcpassword',
          caCert: inlinePem,
        },
        {
          url: 'https://127.0.0.1:19109',
          timeout: 12,
          username: undefined,
          password: undefined,
          caCert: filePem,
        },
      ]);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  /**
   * @target DecredConfig should throw on unsupported type
   * @dependencies
   * - config
   * @scenario
   * - stub decred.type with invalid value 'esplora'
   * @expected
   * - constructor throws Improperly configured error
   */
  it('should throw on unsupported decred.type', () => {
    stubConfigMap({
      'decred.type': 'esplora',
      'decred.initial.height': 900000,
      'decred.interval': 180,
    });

    expect(() => new DecredConfig(Constants.DECRED_CHAIN_NAME)).to.throw(
      /decred configuration type is invalid/
    );
  });

  /**
   * @target DecredConfig should reject malformed endpoint entries, non-string url/cert, and invalid timeouts
   * @dependencies
   * - config
   * @scenario
   * - stub decred.rpc and decred.dcrdata with null, non-string url, non-string cert, and non-positive/Infinity timeouts
   * @expected
   * - constructor throws Improperly configured error in every case
   */
  it('should reject malformed rpc and dcrdata endpoint configs', () => {
    for (const badRpc of [
      null,
      { url: 9109, timeout: 10 },
      { url: '   ', timeout: 10 },
      { url: 'https://127.0.0.1:9109', timeout: 0 },
      { url: 'https://127.0.0.1:9109', timeout: Number.POSITIVE_INFINITY },
      { url: 'https://127.0.0.1:9109', timeout: 10, cert: 123 },
    ]) {
      sinon.restore();
      stubConfigMap({
        'decred.type': 'rpc',
        'decred.initial.height': 900000,
        'decred.interval': 180,
        'decred.rpc': badRpc,
      });
      expect(() => new DecredConfig(Constants.DECRED_CHAIN_NAME)).to.throw(
        /Improperly configured/
      );
    }

    for (const badDcrdata of [
      null,
      { url: {}, timeout: 10 },
      { url: 'https://data.dcr.pw', timeout: -5 },
    ]) {
      sinon.restore();
      stubConfigMap({
        'decred.type': 'dcrdata',
        'decred.initial.height': 900000,
        'decred.interval': 180,
        'decred.dcrdata': badDcrdata,
      });
      expect(() => new DecredConfig(Constants.DECRED_CHAIN_NAME)).to.throw(
        /Improperly configured/
      );
    }
  });

  /**
   * @target AddressManager should validate and decode mainnet Decred addresses
   * @dependencies
   * - AddressManager
   * - address-codec
   * @scenario
   * - initialize AddressManager with chainValidators and chainDecoders
   * - validate and decode a mainnet P2PKH Ds... address and reject a non-Decred address
   * @expected
   * - mainnet Ds... address validates and decodes cleanly; invalid address throws
   */
  it('should validate and decode mainnet Decred addresses via AddressManager', () => {
    const manager = AddressManager.init(chainValidators, chainDecoders);
    const sampleAddr = 'Dsox5MHx186WKmgghG35VzipygaArJK8Aa9';
    expect(() =>
      manager.validateAddress(Constants.DECRED_CHAIN_NAME, sampleAddr)
    ).to.not.throw();
    expect(
      manager.decodeAddress(
        Constants.DECRED_CHAIN_NAME,
        '76a914fc22b52081725ca1b91e7bc97a19a29f02975a9988ac'
      )
    ).to.equal(sampleAddr);
    expect(() =>
      manager.validateAddress(
        Constants.DECRED_CHAIN_NAME,
        'TsValidTestnetShouldFail'
      )
    ).to.throw();
  });
});
