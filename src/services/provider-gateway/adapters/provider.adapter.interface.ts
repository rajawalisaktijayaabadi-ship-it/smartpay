import {
  NormalizedProviderError,
  NormalizedProviderResponse,
  ProviderCapability,
  ProviderExecuteRequest,
  ProviderHealthCheckResult,
  ProviderRequestContext,
  ProviderType,
} from '../../../types/provider-gateway';

/**
 * Universal Provider Adapter Contract
 * All external payment, PPOB, telecom, utility, and digital aggregators implement this interface.
 * Core application business logic never interacts with vendor APIs directly.
 */
export interface ProviderAdapter {
  readonly providerCode: string;
  readonly providerName: string;
  readonly providerType: ProviderType;
  readonly supportedCapabilities: ProviderCapability[];

  /**
   * Initializes or refreshes adapter context (e.g. token cache)
   */
  initialize(context: ProviderRequestContext): Promise<void>;

  /**
   * Executes health check probe
   */
  healthCheck(context: ProviderRequestContext): Promise<ProviderHealthCheckResult>;

  /**
   * Universal execution endpoint for all operations (Create, Inquiry, Payment, Refund, Balance, etc.)
   */
  execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>>;

  /**
   * Normalizes vendor-specific successful responses into canonical format
   */
  normalizeResponse<T = unknown>(
    rawResponse: unknown,
    context: ProviderRequestContext,
    executionTimeMs: number
  ): Promise<NormalizedProviderResponse<T>>;

  /**
   * Normalizes vendor-specific error responses into canonical format
   */
  normalizeError(
    rawError: unknown,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderError>;
}
