import { BaseEntity } from './common';

export enum ProductCategory {
  PULSA = 'PULSA',
  PAKET_DATA = 'PAKET_DATA',
  PLN_TOKEN = 'PLN_TOKEN',
  PLN_TAGIHAN = 'PLN_TAGIHAN',
  PDAM = 'PDAM',
  BPJS_KESEHATAN = 'BPJS_KESEHATAN',
  INTERNET_TV = 'INTERNET_TV',
  MULTIFINANCE = 'MULTIFINANCE',
  E_MONEY = 'E_MONEY',
  GAME_VOUCHER = 'GAME_VOUCHER',
  STREAMING = 'STREAMING',
}

export interface PPOBProduct extends BaseEntity {
  category: ProductCategory;
  code: string;
  name: string;
  brand: string;
  description?: string;
  providerBasePrice: number;
  customerPrice: number;
  resellerPrice: number;
  agentPrice: number;
  status: 'ACTIVE' | 'INACTIVE' | 'DISRUPTED';
  iconUrl?: string;
}
