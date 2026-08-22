export interface ProviderInquiryRequest {
  productCode: string;
  customerAccountNo: string;
  metadata?: Record<string, unknown>;
}

export interface ProviderInquiryResponse {
  success: boolean;
  providerReference: string;
  customerName?: string;
  billAmount?: number;
  adminFee?: number;
  period?: string;
  rawResponse?: Record<string, unknown>;
}

export interface ProviderPurchaseRequest {
  orderId: string;
  productCode: string;
  customerAccountNo: string;
  maxPrice?: number;
}

export interface ProviderPurchaseResponse {
  success: boolean;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  providerReference: string;
  serialNumber?: string; // SN PLN or Voucher SN
  priceCharged: number;
  message?: string;
}

/**
 * Enterprise Provider Adapter Interface
 * All external PPOB / Payment / Travel aggregators implement this boundary
 */
export interface BaseProviderAdapter {
  readonly providerCode: string;
  readonly providerName: string;
  
  checkHealth(): Promise<boolean>;
  checkBalance(): Promise<number>;
  inquiry?(request: ProviderInquiryRequest): Promise<ProviderInquiryResponse>;
  purchase(request: ProviderPurchaseRequest): Promise<ProviderPurchaseResponse>;
  checkStatus(orderId: string, providerReference?: string): Promise<ProviderPurchaseResponse>;
}
