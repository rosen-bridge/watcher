import { expect } from 'chai';
import { initMockedAxios } from '../ergo/objects/axios';
import * as wasm from 'ergo-lib-wasm-nodejs';
import sinon from 'sinon';
import chai from 'chai';
import spies from 'chai-spies';
import withdrawErg from '../ergo/transactions/dataset/withdrawErg.json' assert { type: 'json' };
import withdrawToken from '../ergo/transactions/dataset/withdrawToken.json' assert { type: 'json' };
import { secret1, userAddress } from '../ergo/transactions/permit';
import { mockedResponseBody } from '../ergo/objects/mockedResponseBody';
import { NotEnoughFund } from '../../src/errors/errors';
import { TxType } from '../../src/database/entities/txEntity';
import JsonBigInt from '@rosen-bridge/json-bigint';
import TransactionTest from '../../src/api/TransactionTest';
import { AddressBalance } from '../../src/ergo/interfaces';
import { WatcherDataBase } from '../../src/database/models/watcherModel';
import { Boxes } from '../../src/ergo/boxes';
import { ErgoNetwork } from '../../src/ergo/network/ergoNetwork';
import { ErgoUtils } from '../../src/ergo/utils';
import { fillORM, loadDataBase } from '../database/watcherDatabase';
import { Transaction } from '../../src/api/Transaction';
import express from 'express';
import request from 'supertest';
import { blake2b } from 'blakejs';
import { BoxEntity } from '@rosen-bridge/address-extractor';
import { getConfig } from '../../src/config/config';
import { uint8ArrayToHex } from '../../src/utils/utils';
import withdrawRouter from '../../src/api/withdraw';
import widBox from '../ergoUtils/dataset/WIDBox.json' assert { type: 'json' };

chai.use(spies);
const signedErgTx = wasm.Transaction.from_json(
  JsonBigInt.stringify(withdrawErg)
);
const signedTokenTx = wasm.Transaction.from_json(
  JsonBigInt.stringify(withdrawToken)
);

initMockedAxios();

describe('Transaction', () => {
  let watcherDb: WatcherDataBase, boxes: Boxes;
  before(async () => {
    const ORM = await loadDataBase();
    await fillORM(ORM, true);
    watcherDb = ORM.DB;
    boxes = new Boxes(watcherDb);
    chai.spy.on(boxes, 'getRepoBox', () => {
      return wasm.ErgoBox.from_json(mockedResponseBody.repoBoxWithWIDToken);
    });
    chai.spy.on(Transaction, 'getWatcherState', () => undefined);
    await TransactionTest.setup(userAddress, secret1, boxes, watcherDb);
  });

  afterEach(() => {
    sinon.restore();
    chai.spy.restore();
  });

  describe('withdrawFromWallet', () => {
    /**
     * @target Transaction.withdrawFromWallet should return surplus WID to the owner and keep one in change
     * @dependencies
     * - WatcherDataBase, ErgoNetwork, ErgoUtils.createAndSignTx, TransactionUtils.submitTransaction, getConfig
     * @scenario
     * - request two of three WIDs one nanoERG below the required balance and at it, then request one plus two and the last WID
     * @expected
     * - only the second request pays two WIDs and returns one in change; the other three return 400 before signing
     */
    it('should return surplus WID to the owner and keep one in change', async () => {
      const app = express();
      app.use(express.json());
      app.use('/withdraw', withdrawRouter);
      const header = 'sample-watcher-fixture-input';
      sinon
        .stub(getConfig().general, 'apiKeyHash')
        .value(uint8ArrayToHex(blake2b(header, undefined, 32)));
      const tokenId = widBox.assets[0].tokenId;
      sinon.stub(Transaction, 'watcherWID').value(tokenId);
      const walletBox = new BoxEntity();
      const setBalance = (amount: number, value = widBox.value) => {
        const box = wasm.ErgoBox.from_json(
          JSON.stringify({
            ...widBox,
            boxId: undefined,
            value,
            assets: [{ tokenId, amount }],
          })
        );
        walletBox.serialized = Buffer.from(
          box.sigma_serialize_bytes()
        ).toString('base64');
      };
      sinon.stub(watcherDb, 'getUnspentAddressBoxes').resolves([walletBox]);
      sinon.stub(ErgoNetwork, 'trackMemPool').resolvesArg(0);
      sinon.stub(watcherDb, 'trackTxQueue').resolvesArg(0);
      sinon.stub(ErgoNetwork, 'getHeight').resolves(204201);
      const sign = sinon
        .stub(ErgoUtils, 'createAndSignTx')
        .resolves(signedTokenTx);
      const submit = sinon
        .stub(Transaction.txUtils, 'submitTransaction')
        .resolves();
      const withdraw = (...amounts: number[]) =>
        request(app)
          .post('/withdraw')
          .set('Api-Key', header)
          .send({
            address: '9gwWZGZgZhGjp1ZKNQ5rtxNELamz6trq9tigDsKRy71boWq3Fqq',
            tokens: amounts.map((amount) => ({ tokenId, amount })),
          });
      const minBoxValue = Number(getConfig().general.minBoxValue);
      const fee = Number(getConfig().general.fee);
      const changeFloor = wasm.BoxValue.SAFE_USER_MIN().as_i64().as_num();
      const required =
        minBoxValue + fee + Math.max(minBoxValue, changeFloor + 1);
      setBalance(3, required - 1);
      expect((await withdraw(2)).status).to.equal(400);
      expect(sign.called).to.be.false;
      expect(submit.called).to.be.false;
      setBalance(3, required);
      expect((await withdraw(2)).status).to.equal(200);
      const [, inputs, outputs, height] = sign.firstCall.args;
      expect(outputs[0].tokens().get(0).amount().as_i64().to_str()).to.equal(
        '2'
      );
      const change = ErgoUtils.createChangeBox(
        inputs,
        outputs,
        height,
        secret1
      );
      expect(change?.tokens().get(0).id().to_str()).to.equal(tokenId);
      expect(change?.tokens().get(0).amount().as_i64().to_str()).to.equal('1');
      expect((await withdraw(1, 2)).status).to.equal(400);
      setBalance(1);
      expect((await withdraw(1)).status).to.equal(400);
      expect(sign.calledOnce).to.be.true;
      expect(submit.calledOnce).to.be.true;
    });

    /**
     * @target Transactions.withdrawFromWallet should create erg tx
     * and call submitTransaction successfully
     * @dependencies
     * @scenario
     * - mock ErgoNetwork and ErgoUtils
     * - run the function
     * - check the result
     * @expected
     * - txUtils.submitTransaction should be called with signedTx and TxType.REDEEM
     */
    it('Transaction.withdrawFromWallet should create erg tx and call submitTransaction successfully', async () => {
      // mock ErgoNetwork and ErgoUtils
      sinon.stub(ErgoNetwork, 'getHeight').resolves(111);
      chai.spy.on(ErgoNetwork, 'trackMemPool', (box: wasm.ErgoBox) => box);
      sinon.stub(ErgoUtils, 'createAndSignTx').resolves(signedErgTx);
      chai.spy.on(
        TransactionTest.txUtils,
        'submitTransaction',
        (tx: any) => tx
      );

      // run the function
      const amount: AddressBalance = {
        nanoErgs: 1100000n,
        tokens: [],
      };
      const address = '9gwWZGZgZhGjp1ZKNQ5rtxNELamz6trq9tigDsKRy71boWq3Fqq';
      await TransactionTest.getInstance().withdrawFromWallet(amount, address);

      // check the result
      expect(TransactionTest.txUtils.submitTransaction).to.have.called.with(
        signedErgTx,
        TxType.REDEEM
      );
    });

    /**
     * @target Transactions.withdrawFromWallet should create token tx
     * and call submitTransaction successfully
     * @dependencies
     * @scenario
     * - mock ErgoNetwork and ErgoUtils
     * - run the function
     * - check the result
     * @expected
     * - txUtils.submitTransaction should be called with signedTx and TxType.REDEEM
     */
    it('Transaction.withdrawFromWallet should create token tx and call submitTransaction successfully', async () => {
      // mock ErgoNetwork and ErgoUtils
      sinon.stub(ErgoNetwork, 'getHeight').resolves(111);
      chai.spy.on(ErgoNetwork, 'trackMemPool', (box: wasm.ErgoBox) => box);
      sinon.stub(ErgoUtils, 'createAndSignTx').resolves(signedTokenTx);
      chai.spy.on(
        TransactionTest.txUtils,
        'submitTransaction',
        (tx: any) => tx
      );

      // run the function
      const amount: AddressBalance = {
        nanoErgs: 1100000n,
        tokens: [
          {
            tokenId:
              '844e3cf44b3181b4cacbccbf7596d341f41147d73daf4b565ecaac983aba2508',
            amount: 200n,
          },
        ],
      };
      const address = '9gwWZGZgZhGjp1ZKNQ5rtxNELamz6trq9tigDsKRy71boWq3Fqq';
      await TransactionTest.getInstance().withdrawFromWallet(amount, address);

      // check the result
      expect(TransactionTest.txUtils.submitTransaction).to.have.called.with(
        signedTokenTx,
        TxType.REDEEM
      );
    });

    /**
     * @target Transactions.withdrawFromWallet should throw error when erg is not enough
     * @dependencies
     * @scenario
     * - mock ErgoNetwork and ErgoUtils
     * - run the function and expect the error
     * @expected
     * - should throw error of type NotEnoughFund and specific message
     */
    it('Transaction.withdrawFromWallet should throw error when erg is not enough', async () => {
      // mock ErgoNetwork and ErgoUtils
      sinon.stub(ErgoNetwork, 'getHeight').resolves(111);
      chai.spy.on(ErgoNetwork, 'trackMemPool', (box: wasm.ErgoBox) => box);
      sinon.stub(ErgoUtils, 'createAndSignTx').resolves(signedErgTx);

      // run the function and expect the error
      const amount: AddressBalance = {
        nanoErgs: 1861100000n,
        tokens: [],
      };
      const address = '9gwWZGZgZhGjp1ZKNQ5rtxNELamz6trq9tigDsKRy71boWq3Fqq';
      await expect(
        TransactionTest.getInstance().withdrawFromWallet(amount, address)
      ).to.rejectedWith(
        NotEnoughFund,
        'Not enough fund to create the transaction. Uncovered value: 2200000, Uncovered assets: []'
      );
    });

    /**
     * @target Transactions.withdrawFromWallet should throw error when token is not enough
     * @dependencies
     * @scenario
     * - mock ErgoNetwork and ErgoUtils
     * - run the function and expect the error
     * @expected
     * - should throw error of type NotEnoughFund and specific message
     */
    it('Transaction.withdrawFromWallet should throw error when token is not enough', async () => {
      // mock ErgoNetwork and ErgoUtils
      sinon.stub(ErgoNetwork, 'getHeight').resolves(111);
      chai.spy.on(ErgoNetwork, 'trackMemPool', (box: wasm.ErgoBox) => box);
      sinon.stub(ErgoUtils, 'createAndSignTx').resolves(signedErgTx);

      // run the function and expect the error
      const amount: AddressBalance = {
        nanoErgs: 1100000n,
        tokens: [
          {
            tokenId: 'a',
            amount: 1n,
          },
        ],
      };
      const address = '9gwWZGZgZhGjp1ZKNQ5rtxNELamz6trq9tigDsKRy71boWq3Fqq';
      await expect(
        TransactionTest.getInstance().withdrawFromWallet(amount, address)
      ).to.rejectedWith(
        NotEnoughFund,
        'Not enough fund to create the transaction. Uncovered value: 0, Uncovered assets: [{"tokenId":"a","value":1}]'
      );
    });
  });
});
