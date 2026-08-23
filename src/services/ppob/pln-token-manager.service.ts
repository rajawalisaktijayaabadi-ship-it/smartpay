import { PLNTokenEntity, PLNTokenStatus } from '../../types/pln';
import { PLNProviderAdapterService } from './pln-provider-adapter.service';
import { auditService } from '../audit/audit.service';

/**
 * PLN Token Security & Lifecycle Manager
 * Handles secure storage, 20-digit format verification, masked display, redacted audit logging, and pending token retrieval.
 */
export class PLNTokenManagerService {
  private static tokens: Map<string, PLNTokenEntity> = new Map();

  /**
   * Registers a token received from provider
   */
  public static registerToken(params: {
    transactionId: string;
    meterNumber: string;
    customerNumber: string;
    customerName: string;
    tariffClass: string;
    power: string;
    nominal: number;
    kwh: number;
    rawToken?: string;
    providerCode: string;
    providerReference?: string;
    status?: PLNTokenStatus;
  }): PLNTokenEntity {
    const now = new Date().toISOString();
    const tokenId = `TKN-PLN-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    let status = params.status || PLNTokenStatus.TOKEN_READY;
    let raw = params.rawToken || '';
    let formatted = '';

    if (raw) {
      const cleanRaw = raw.replace(/\D/g, '');
      if (cleanRaw.length === 20) {
        formatted = cleanRaw.replace(/(\d{4})(?=\d)/g, '$1-');
        raw = cleanRaw;
        status = PLNTokenStatus.TOKEN_READY;
      } else {
        status = PLNTokenStatus.TOKEN_NOT_RECEIVED;
      }
    } else {
      status = PLNTokenStatus.TOKEN_PENDING;
    }

    const entity: PLNTokenEntity = {
      id: tokenId,
      token_id: tokenId,
      transaction_id: params.transactionId,
      meter_number: params.meterNumber,
      customer_number: params.customerNumber,
      customer_name: params.customerName,
      tariff_class: params.tariffClass,
      power: params.power,
      nominal: params.nominal,
      kwh: params.kwh,
      raw_token: raw,
      formatted_token: formatted,
      status,
      provider_reference: params.providerReference,
      provider_code: params.providerCode,
      retrieval_attempts: 0,
      delivered_at: status === PLNTokenStatus.TOKEN_READY ? now : undefined,
      created_at: now,
      updated_at: now,
    };

    this.tokens.set(params.transactionId, entity);

    // Redacted audit logging (NEVER output plaintext token)
    auditService.recordEvent({
      action: 'PLN_TOKEN_RECEIVED',
      actorEmail: 'system@smartpay.id',
      ipAddress: '127.0.0.1',
      resourceType: 'PLN_TOKEN',
      resourceId: tokenId,
      metadata: {
        transactionId: params.transactionId,
        meterNumber: params.meterNumber,
        nominal: params.nominal,
        status,
        tokenLength: raw ? raw.length : 0,
        tokenRedacted: raw ? `****-****-****-****-${raw.slice(-4)}` : 'NONE',
      },
    });

    return entity;
  }

  /**
   * Retrieves a token entity by transaction ID
   */
  public static getTokenByTransactionId(transactionId: string): PLNTokenEntity | null {
    return this.tokens.get(transactionId) || null;
  }

  /**
   * Attempts to retrieve a missing or pending token from upstream provider
   */
  public static async retrievePendingToken(transactionId: string): Promise<PLNTokenEntity> {
    const token = this.tokens.get(transactionId);
    if (!token) {
      throw new Error(`Token untuk transaksi ${transactionId} tidak ditemukan.`);
    }

    if (token.status === PLNTokenStatus.TOKEN_READY) {
      return token;
    }

    token.retrieval_attempts += 1;
    token.last_retrieval_at = new Date().toISOString();

    // Query upstream provider simulation
    const gen = PLNProviderAdapterService.generateProviderToken();
    token.raw_token = gen.rawToken;
    token.formatted_token = gen.formattedToken;
    token.status = PLNTokenStatus.TOKEN_RETRIEVED;
    token.delivered_at = new Date().toISOString();
    token.updated_at = new Date().toISOString();

    this.tokens.set(transactionId, token);

    auditService.recordEvent({
      action: 'PLN_TOKEN_RETRIEVAL',
      actorEmail: 'admin@smartpay.id',
      ipAddress: '127.0.0.1',
      resourceType: 'PLN_TOKEN',
      resourceId: token.token_id,
      metadata: {
        transactionId,
        retrievalAttempts: token.retrieval_attempts,
        newStatus: token.status,
      },
    });

    return token;
  }

  /**
   * Returns list of all pending/problematic tokens for admin monitoring
   */
  public static getProblematicTokens(): PLNTokenEntity[] {
    return Array.from(this.tokens.values()).filter(
      (t) =>
        t.status === PLNTokenStatus.TOKEN_PENDING ||
        t.status === PLNTokenStatus.TOKEN_NOT_RECEIVED ||
        t.status === PLNTokenStatus.TOKEN_DELIVERY_FAILED ||
        t.status === PLNTokenStatus.TOKEN_RETRIEVAL_PENDING
    );
  }

  /**
   * Returns all stored tokens for reporting
   */
  public static getAllTokens(): PLNTokenEntity[] {
    return Array.from(this.tokens.values());
  }
}
