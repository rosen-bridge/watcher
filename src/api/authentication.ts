import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { blake2b } from 'blakejs';
import { getConfig } from '../config/config';
import {
  base64ToArrayBuffer,
  uint8ArrayToBase64,
  uint8ArrayToHex,
} from '../utils/utils';
import { ApiError } from '../errors/apiErrors';
import { HttpStatus } from '../constants';
import { sendApiError } from '../errors/apiErrors/utils';

const authenticateKey = (req: Request, res: Response, next: NextFunction) => {
  const api_key = req.header('Api-Key');
  if (api_key && isValidApiKey(api_key)) {
    next();
  } else {
    sendApiError(
      res,
      new ApiError("Api-Key doesn't exist or it is wrong", HttpStatus.FORBIDDEN)
    );
  }
};

/**
 * compare two UTF-8 strings in constant time when lengths match
 */
const constantTimeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * check api_key according to old method (pure hash) and salted hash
 * @param api_key
 */
const isValidApiKey = (api_key: string) => {
  const configuredHash = getConfig().general.apiKeyHash;
  if (!configuredHash) return false;
  const isSaltedHash = configuredHash.includes('$');
  let isValidHash: boolean;
  if (isSaltedHash) {
    const splitSaltedHash = configuredHash.split('$');
    if (
      splitSaltedHash.length !== 3 ||
      splitSaltedHash[0] !== '' ||
      !splitSaltedHash[1] ||
      !splitSaltedHash[2]
    )
      return false;
    let saltBytes: Uint8Array;
    try {
      saltBytes = base64ToArrayBuffer(splitSaltedHash[1]);
    } catch {
      return false;
    }
    const saltedPass = Buffer.concat([saltBytes, Buffer.from(api_key)]);
    isValidHash = constantTimeEqual(
      uint8ArrayToBase64(blake2b(saltedPass, undefined, 32)),
      splitSaltedHash[2]
    );
  } else {
    isValidHash = constantTimeEqual(
      uint8ArrayToHex(blake2b(api_key, undefined, 32)),
      configuredHash
    );
  }
  return isValidHash;
};

export { authenticateKey };
