import {
  PaymentMethodCode,
  PaymentMethodContext,
  PaymentMethodResult,
  PaymentStatusResult,
  CancelPaymentResult,
  RefundPaymentResult,
  PaymentValidationResult,
  PaymentMethodStatusContext,
  PaymentMethodRefundContext,
  PaymentMethodEntity,
  PaymentMethodCategory,
  NormalizedPaymentEvent,
} from '../../types/payment-method';
import { paymentMethodRegistry } from './payment-method-registry';
import { PaymentMethodValidator } from './payment-method-validator';
import { paymentMethodRepository } from '../../repositories/payment-method.repository';
import { paymentMethodProviderRepository } from '../../repositories/payment-method-provider.repository';
import { QRISPaymentMethodAdapter } from './adapters/qris.adapter';
import { VirtualAccountPaymentMethodAdapter } from './adapters/virtual-account.adapter';
import { BankTransferPaymentMethodAdapter } from './adapters/bank-transfer.adapter';
import { EWalletPaymentMethodAdapter } from './adapters/ewallet.adapter';
import { PaymentLinkAdapter } from './adapters/payment-link.adapter';
import { CardPaymentMethodAdapter } from './adapters/card.adapter';
import { RetailPaymentMethodAdapter } from './adapters/retail.adapter';
import { auditLogRepository } from '../../repositories/audit-log.repository';

export class PaymentMethodEngine {
  private static instance: PaymentMethodEngine;
  private initialized: boolean = false;

  private constructor() {
    this.bootstrapAdapters();
  }

  public static getInstance(): PaymentMethodEngine {
    if (!PaymentMethodEngine.instance) {
      PaymentMethodEngine.instance = new PaymentMethodEngine();
    }
    return PaymentMethodEngine.instance;
  }

  /**
   * Register all 7 core payment method adapters into the dynamic registry
   */
  private bootstrapAdapters(): void {
    if (this.initialized) return;

    paymentMethodRegistry.register(new QRISPaymentMethodAdapter());
    paymentMethodRegistry.register(new VirtualAccountPaymentMethodAdapter());
    paymentMethodRegistry.register(new BankTransferPaymentMethodAdapter());
    paymentMethodRegistry.register(new EWalletPaymentMethodAdapter());
    paymentMethodRegistry.register(new PaymentLinkAdapter());
    paymentMethodRegistry.register(new CardPaymentMethodAdapter());
    paymentMethodRegistry.register(new RetailPaymentMethodAdapter());

    this.initialized = true;
  }

  /**
   * Validate payment intent before execution
   */
  public async validatePayment(context: PaymentMethodContext): Promise<PaymentValidationResult> {
    const adapter = paymentMethodRegistry.get(context.paymentMethodCode);
    if (!adapter) {
      return {
        isValid: false,
        errorCode: 'PAYMENT_METHOD_NOT_SUPPORTED',
        errorMessage: `Metode pembayaran ${context.paymentMethodCode} belum didukung oleh engine`,
      };
    }
    return adapter.validate(context);
  }

  /**
   * Main entry point: Execute payment instruction generation via selected method adapter
   */
  public async processPayment(context: PaymentMethodContext): Promise<PaymentMethodResult> {
    const adapter = paymentMethodRegistry.get(context.paymentMethodCode);
    if (!adapter) {
      return {
        success: false,
        paymentMethod: context.paymentMethodCode,
        providerId: 'NONE',
        providerReference: '',
        instructionType: 'DIRECT',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorCode: 'PAYMENT_METHOD_NOT_REGISTERED',
        errorMessage: `Payment method adapter for ${context.paymentMethodCode} is not registered in engine registry`,
      };
    }

    // Step 1: Pre-validation
    const validation = await adapter.validate(context);
    if (!validation.isValid) {
      return {
        success: false,
        paymentMethod: context.paymentMethodCode,
        providerId: 'NONE',
        providerReference: '',
        instructionType: 'DIRECT',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorCode: validation.errorCode || 'VALIDATION_FAILED',
        errorMessage: validation.errorMessage || 'Validasi pembayaran gagal',
      };
    }

    // Step 2: Invoke method adapter
    try {
      const result = await adapter.createPayment(context);
      
      // Log audit
      await auditLogRepository.create({
        actorId: context.userId || 'SYSTEM',
        actorRole: 'CUSTOMER' as any,
        actorEmail: context.userEmail || 'system@nusantarapay.id',
        action: 'PAYMENT_METHOD_DISPATCHED' as any,
        resource: 'PAYMENT_METHOD_ENGINE',
        resourceId: context.intentId,
        ipAddress: context.ipAddress || '127.0.0.1',
        userAgent: context.userAgent || 'NusantaraPaymentEngine/1.0',
        metadata: {
          method: context.paymentMethodCode,
          providerId: result.providerId,
          providerRef: result.providerReference,
          amount: context.amount,
          fee: result.feeAmount,
          instructionType: result.instructionType,
        },
      });

      return result;
    } catch (err: any) {
      return {
        success: false,
        paymentMethod: context.paymentMethodCode,
        providerId: 'NONE',
        providerReference: '',
        instructionType: 'DIRECT',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorCode: 'PAYMENT_METHOD_ADAPTER_ERROR',
        errorMessage: err.message || 'Gagal memproses metode pembayaran via adapter',
      };
    }
  }

  /**
   * Get payment status inquiry
   */
  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    const adapter = paymentMethodRegistry.get(context.paymentMethodCode);
    if (!adapter) {
      throw new Error(`Adapter for ${context.paymentMethodCode} not found`);
    }
    return adapter.getPaymentStatus(context);
  }

  /**
   * Cancel payment instruction
   */
  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    const adapter = paymentMethodRegistry.get(context.paymentMethodCode);
    if (!adapter) {
      throw new Error(`Adapter for ${context.paymentMethodCode} not found`);
    }
    return adapter.cancelPayment(context);
  }

  /**
   * Refund payment
   */
  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    const adapter = paymentMethodRegistry.get(context.paymentMethodCode);
    if (!adapter) {
      throw new Error(`Adapter for ${context.paymentMethodCode} not found`);
    }
    return adapter.refundPayment(context);
  }

  /**
   * Get available payment methods filtered dynamically
   */
  public async getAvailableMethods(options?: {
    amount?: number;
    currency?: string;
    category?: PaymentMethodCategory;
    merchantId?: string;
    customerVisibleOnly?: boolean;
  }): Promise<Array<PaymentMethodEntity & { calculatedFee: number; totalPayable: number; available: boolean; unavailableReason?: string }>> {
    const methods = await paymentMethodRepository.findAll({
      category: options?.category,
      customerVisibleOnly: options?.customerVisibleOnly ?? true,
      currency: options?.currency,
    });

    const amount = options?.amount || 0;

    return methods.data.map((method) => {
      const isWithinLimits = amount === 0 || (amount >= method.minAmount && amount <= method.maxAmount);
      const isMethodActive = method.status === 'ACTIVE';
      const available = isWithinLimits && isMethodActive;
      
      let unavailableReason: string | undefined;
      if (!isMethodActive) {
        unavailableReason = method.status === 'MAINTENANCE' ? 'Sedang dalam pemeliharaan' : 'Metode nonaktif';
      } else if (amount > 0 && amount < method.minAmount) {
        unavailableReason = `Min. transaksi Rp ${method.minAmount.toLocaleString('id-ID')}`;
      } else if (amount > 0 && amount > method.maxAmount) {
        unavailableReason = `Maks. transaksi Rp ${method.maxAmount.toLocaleString('id-ID')}`;
      }

      const calculatedFee = amount > 0 ? PaymentMethodValidator.calculateFee(amount, method) : method.fees.fixedFee;
      const totalPayable = amount + (method.fees.feeBearer === 'CUSTOMER' ? calculatedFee : 0);

      return {
        ...method,
        calculatedFee,
        totalPayable,
        available,
        unavailableReason,
      };
    });
  }

  /**
   * Webhook normalization
   */
  public async normalizeWebhook(
    paymentMethodCode: PaymentMethodCode,
    payload: any,
    headers?: Record<string, string>
  ): Promise<NormalizedPaymentEvent> {
    const adapter = paymentMethodRegistry.get(paymentMethodCode);
    if (adapter && adapter.handleWebhook) {
      return adapter.handleWebhook(payload, headers);
    }

    return {
      eventId: payload?.id || `evt_norm_${Date.now()}`,
      eventType: payload?.status === 'PAID' || payload?.status === 'SUCCESS' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
      provider: payload?.provider || 'GENERIC_GATEWAY',
      paymentMethod: paymentMethodCode,
      paymentReference: payload?.reference || payload?.order_id || '',
      providerReference: payload?.provider_ref || payload?.trx_id || '',
      amount: Number(payload?.amount || 0),
      currency: payload?.currency || 'IDR',
      status: payload?.status || 'PENDING',
      occurredAt: new Date().toISOString(),
      rawPayload: payload,
    };
  }
}

export const paymentMethodEngine = PaymentMethodEngine.getInstance();
