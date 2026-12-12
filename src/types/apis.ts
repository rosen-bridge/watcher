export interface TokenInterface {
  tokenId: string;
  amount: string | number;
}

export interface CastReqInterface {
  tokens: TokenInterface[];
  address: string;
}
