import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { AddressBalance, TokenData } from '../ergo/interfaces';
import { Transaction } from './Transaction';
import { ERGO_NATIVE_ASSET } from '../config/constants';
import { BoxValue } from 'ergo-lib-wasm-nodejs';
import { DefaultLogger } from '@rosen-bridge/abstract-logger';
import { authenticateKey } from './authentication';
import { CastReqInterface, TokenInterface } from '../types/apis';
import { HttpStatus } from '../constants';
import { ApiError, ApiValidationError } from '../errors/apiErrors';
import { sendApiError } from '../errors/apiErrors/utils';

const logger = DefaultLogger.getInstance().child(import.meta.url);

const withdrawRouter = express.Router();

interface WithdrawBody {
  amount: AddressBalance;
  address: string;
}

/**
 * Casts the request body to a WithdrawBody object
 * @param reqBody
 * @returns WithdrawBody object with BigInts
 */
const castReqBodyToWithdrawBody = (reqBody: CastReqInterface): WithdrawBody => {
  let nanoErgs = 0n;
  const tokens: Array<Omit<TokenData, 'name'>> = [];
  reqBody.tokens.forEach((token: TokenInterface) => {
    if (Transaction.watcherWID && token.tokenId === Transaction.watcherWID) {
      throw new ApiError(
        'Cannot withdraw watcher WID token',
        HttpStatus.BAD_REQUEST
      );
    }
    if (token.tokenId === ERGO_NATIVE_ASSET) {
      nanoErgs = BigInt(token.amount);
    } else {
      tokens.push({ tokenId: token.tokenId, amount: BigInt(token.amount) });
    }
  });
  nanoErgs =
    nanoErgs === 0n
      ? BigInt(BoxValue.SAFE_USER_MIN().as_i64().to_str())
      : nanoErgs;
  return {
    amount: {
      nanoErgs,
      tokens,
    },
    address: reqBody.address,
  };
};

/**
 * Api for withdrawing from the watcher wallet
 */
withdrawRouter.post(
  '/',
  authenticateKey,
  body('address').notEmpty().withMessage('address is required!').isString(),
  body('tokens')
    .isArray({ min: 1 })
    .withMessage('tokens must be a non-empty array!'),
  body('tokens.*.tokenId')
    .notEmpty()
    .withMessage('tokenId is required!')
    .isString(),
  body('tokens.*.amount')
    .custom(
      (v) =>
        (typeof v === 'string' && /^[1-9]\d*$/.test(v)) ||
        (Number.isSafeInteger(v) && v > 0)
    )
    .withMessage('amount must be a positive integer!'),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ApiValidationError(errors);
      }
      const withdrawBody = castReqBodyToWithdrawBody(req.body);
      const txInstance = Transaction.getInstance();
      const txId = await txInstance.withdrawFromWallet(
        withdrawBody.amount,
        withdrawBody.address
      );
      res
        .status(HttpStatus.OK)
        .contentType('application/json')
        .send(JSON.stringify({ txId, status: 'OK' }));
    } catch (e) {
      if (!(e instanceof ApiError)) {
        logger.warn(`An error occurred while withdrawing from wallet: ${e}`);
      }
      sendApiError(res, e);
    }
  }
);

export default withdrawRouter;
