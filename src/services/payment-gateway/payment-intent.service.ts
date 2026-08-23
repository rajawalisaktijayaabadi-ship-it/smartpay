import { paymentIntentRepository } from '../../repositories/payment-intent.repository';
import { paymentOrderRepository } from '../../repositories/payment-order.repository';
import { paymentAttemptRepository } from '../../repositories/payment-attempt.repository';
import { paymentRefundRepository } from '../../repositories/payment-refund.repository';
import {
  PaymentIntent,
  PaymentOrder,
  PaymentAttempt,
  PaymentIntentStatus,
  PaymentOrderStatus,
  PaymentAttemptStatus,
  PaymentMethodCategory,
  PaymentErrorCode,
  PaymentInstruction,
} from '../../types/payment-gateway';
import { PaymentStateMachine } from './payment-state-machine';
import { PaymentIdempotencyService } from './payment-idempotency.service';
import { PaymentRoutingService } from './payment-routing.service';
import { PaymentProviderAdapterFactory } from './payment-provider-adapters/payment-provider-adapter.factory';
import { ProviderHealthService } from './provider-health.service';
import { transactionRepository } from '../../repositories/transaction.repository';
import { TransactionStatus } from '../../types/transaction';
import { doubleEntryItemRepository } from '../../repositories/ledger-entry.repository';
import { FinancialAccountType, EntryType } from '../../types/double-entry';

export interface CreatePaymentIntentDTO {
  userId: string;
  merchantId?: string;
  orderId?: string;
  transactionId?: string;
  amount: number;
  currency?: string;
  description?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paymentMethod?: PaymentMethodCategory;
  providerId?: string;
  expiryMinutes?: number;
  metadata?: Record<string, unknown>;
}

export class PaymentIntentService {
  /**
   * Create a new Payment Intent, Order, Attempt, and Provider Instruction
   */
  async createIntent(
    dto: CreatePaymentIntentDTO,
    idempotencyKey?: string
  ): Promise<{
    intent: PaymentIntent;
    order: PaymentOrder;
    attempt: PaymentAttempt;
    instruction: PaymentInstruction;
  }> {
    // 1. Idempotency Check
    const { isReplay, existingRecord } = await PaymentIdempotencyService.checkOrRegisterKey({
      key: idempotencyKey,
      scope: 'PAYMENT_INTENT_CREATE',
      payload: dto,
    });

    if (isReplay && existingRecord && existingRecord.paymentIntentId) {
      const existingIntent = await paymentIntentRepository.findById(existingRecord.paymentIntentId);
      if (existingIntent) {
        const order = (await paymentOrderRepository.findByIntentId(existingIntent.intentId))!;
        const attempts = await paymentAttemptRepository.findByIntentId(existingIntent.intentId);
        const attempt = attempts[0] || ({} as PaymentAttempt);
        const instruction = (existingIntent.metadata?.instruction as PaymentInstruction) || {};
        return { intent: existingIntent, order, attempt, instruction };
      }
    }

    // 2. Validate Inputs
    if (!dto.userId) {
      throw new Error('userId is required to create payment intent');
    }
    if (!dto.amount || dto.amount <= 0) {
      throw new Error('Valid positive amount is required');
    }

    const currency = dto.currency || 'IDR';
    const method = dto.paymentMethod || PaymentMethodCategory.QRIS;
    const expiryMinutes = dto.expiryMinutes || 30;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60000).toISOString();
    const intentId = `PI-${Date.now().toString().slice(-6)}${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentOrderId = `PO-${Date.now().toString().slice(-6)}${Math.floor(1000 + Math.random() * 9000)}`;
    const attemptId = `PA-${Date.now().toString().slice(-6)}${Math.floor(1000 + Math.random() * 9000)}`;
    const orderId = dto.orderId || `ORD-${Date.now()}`;

    // 3. Provider Routing
    const provider = await PaymentRoutingService.selectProvider({
      method,
      amount: dto.amount,
      preferredProviderId: dto.providerId,
    });

    // 4. Create Payment Intent in REQUIRES_PAYMENT state
    const intent = await paymentIntentRepository.create({
      intentId,
      userId: dto.userId,
      merchantId: dto.merchantId || 'mch_smartpay_main',
      orderId,
      transactionId: dto.transactionId,
      amount: dto.amount,
      currency,
      description: dto.description || `Pembayaran ${method} ${intentId}`,
      customerName: dto.customerName || 'Customer SmartPay',
      customerEmail: dto.customerEmail || 'customer@smartpay.id',
      customerPhone: dto.customerPhone || '081234567890',
      status: PaymentIntentStatus.REQUIRES_PAYMENT,
      selectedPaymentMethod: method,
      selectedProviderId: provider.providerId,
      refundedAmount: 0,
      expiresAt,
      metadata: { ...dto.metadata },
    });

    // 5. Create Payment Order
    const order = await paymentOrderRepository.create({
      paymentOrderId,
      intentId,
      transactionId: dto.transactionId,
      merchantId: dto.merchantId || 'mch_smartpay_main',
      amount: dto.amount,
      currency,
      status: PaymentOrderStatus.PENDING,
      reference: orderId,
      expiresAt,
    });

    // 6. Create Initial Payment Attempt
    let attempt = await paymentAttemptRepository.create({
      attemptId,
      paymentOrderId,
      intentId,
      paymentMethodId: method,
      providerId: provider.providerId,
      attemptNumber: 1,
      amount: dto.amount,
      status: PaymentAttemptStatus.INITIATED,
      startedAt: new Date().toISOString(),
      expiresAt,
      metadata: {},
    });

    // 7. Call Provider Adapter
    const startMs = Date.now();
    const adapter = PaymentProviderAdapterFactory.getAdapter(provider.providerId);
    let providerResult;
    try {
      providerResult = await adapter.createPayment({
        intent,
        order,
        attempt,
        provider,
        method,
      });

      await ProviderHealthService.recordTelemetry({
        providerId: provider.providerId,
        latencyMs: Date.now() - startMs,
        isSuccess: providerResult.success,
      });
    } catch (err: any) {
      await ProviderHealthService.recordTelemetry({
        providerId: provider.providerId,
        latencyMs: Date.now() - startMs,
        isSuccess: false,
      });
      throw err;
    }

    // 8. Update Attempt & Intent with Provider Instruction
    attempt = await paymentAttemptRepository.update(attempt.id, {
      status: providerResult.status,
      providerReference: providerResult.providerReference,
      providerPaymentId: providerResult.providerPaymentId,
      metadata: { instruction: providerResult.instruction },
    });

    const updatedIntent = await paymentIntentRepository.update(intent.id, {
      status: PaymentIntentStatus.REQUIRES_PAYMENT,
      metadata: {
        ...intent.metadata,
        instruction: providerResult.instruction,
        providerReference: providerResult.providerReference,
      },
    });

    // 9. Save Idempotency Response
    if (idempotencyKey) {
      await PaymentIdempotencyService.saveResponse({
        key: idempotencyKey,
        scope: 'PAYMENT_INTENT_CREATE',
        paymentIntentId: intent.intentId,
        responseStatus: 200,
        responseBody: {
          intentId: updatedIntent.intentId,
          paymentOrderId: order.paymentOrderId,
          status: updatedIntent.status,
        },
      });
    }

    return {
      intent: updatedIntent,
      order,
      attempt,
      instruction: providerResult.instruction,
    };
  }

  /**
   * Confirm / Finalize Payment (e.g. customer completed payment or simulator confirmed)
   */
  async confirmPayment(
    intentId: string,
    options?: { paymentReference?: string; paidAmount?: number }
  ): Promise<{ intent: PaymentIntent; order: PaymentOrder }> {
    const releaseLock = await paymentIntentRepository.acquireLock(intentId);
    try {
      const intent = await paymentIntentRepository.findById(intentId);
      if (!intent) {
        const error: any = new Error(`PaymentIntent ${intentId} not found`);
        error.code = PaymentErrorCode.PAYMENT_NOT_FOUND;
        throw error;
      }

      if (intent.status === PaymentIntentStatus.SUCCEEDED) {
        const order = (await paymentOrderRepository.findByIntentId(intent.intentId))!;
        return { intent, order };
      }

      // Check state machine validity
      PaymentStateMachine.assertValidIntentTransition(
        intent.status,
        PaymentIntentStatus.SUCCEEDED,
        intent.intentId
      );

      // Update Intent to SUCCEEDED
      const updatedIntent = await paymentIntentRepository.update(intent.id, {
        status: PaymentIntentStatus.SUCCEEDED,
      });

      // Update Order to SUCCEEDED
      let order = await paymentOrderRepository.findByIntentId(intent.intentId);
      if (order) {
        order = await paymentOrderRepository.update(order.id, {
          status: PaymentOrderStatus.SUCCEEDED,
        });
      }

      // Update Latest Attempt to SUCCEEDED
      const attempts = await paymentAttemptRepository.findByIntentId(intent.intentId);
      if (attempts.length > 0) {
        await paymentAttemptRepository.update(attempts[0].id, {
          status: PaymentAttemptStatus.SUCCEEDED,
          completedAt: new Date().toISOString(),
        });
      }

      // Sync with Transaction Engine if linked
      if (intent.transactionId) {
        const trx = await transactionRepository.findById(intent.transactionId);
        if (trx && trx.status !== TransactionStatus.SUCCESS) {
          await transactionRepository.update(trx.id, {
            status: TransactionStatus.SUCCESS,
            completedAt: new Date().toISOString(),
          });
        }
      }

      // Post Double-Entry Ledger Entry
      await this.postLedgerJournal(updatedIntent);

      return { intent: updatedIntent, order: order! };
    } finally {
      releaseLock();
    }
  }

  /**
   * Cancel Payment Intent
   */
  async cancelIntent(intentId: string, reason?: string): Promise<PaymentIntent> {
    const releaseLock = await paymentIntentRepository.acquireLock(intentId);
    try {
      const intent = await paymentIntentRepository.findById(intentId);
      if (!intent) {
        const error: any = new Error(`PaymentIntent ${intentId} not found`);
        error.code = PaymentErrorCode.PAYMENT_NOT_FOUND;
        throw error;
      }

      PaymentStateMachine.assertValidIntentTransition(
        intent.status,
        PaymentIntentStatus.CANCELLED,
        intent.intentId
      );

      const updated = await paymentIntentRepository.update(intent.id, {
        status: PaymentIntentStatus.CANCELLED,
        metadata: { ...intent.metadata, cancelReason: reason || 'Cancelled by user/merchant' },
      });

      const order = await paymentOrderRepository.findByIntentId(intent.intentId);
      if (order) {
        await paymentOrderRepository.update(order.id, { status: PaymentOrderStatus.CANCELLED });
      }

      return updated;
    } finally {
      releaseLock();
    }
  }

  /**
   * Refresh payment status by querying upstream provider adapter
   */
  async refreshPayment(intentId: string): Promise<PaymentIntent> {
    const intent = await paymentIntentRepository.findById(intentId);
    if (!intent) {
      const error: any = new Error(`PaymentIntent ${intentId} not found`);
      error.code = PaymentErrorCode.PAYMENT_NOT_FOUND;
      throw error;
    }

    if (PaymentStateMachine.isTerminalIntentStatus(intent.status)) {
      return intent;
    }

    const attempts = await paymentAttemptRepository.findByIntentId(intent.intentId);
    const latestAttempt = attempts[0];
    if (!latestAttempt || !latestAttempt.providerReference) {
      return intent;
    }

    const provider = await PaymentRoutingService.selectProvider({
      method: (intent.selectedPaymentMethod as PaymentMethodCategory) || PaymentMethodCategory.QRIS,
      amount: intent.amount,
      preferredProviderId: intent.selectedProviderId,
    });

    const adapter = PaymentProviderAdapterFactory.getAdapter(provider.providerId);
    const statusResult = await adapter.getPaymentStatus({
      providerReference: latestAttempt.providerReference,
      attempt: latestAttempt,
      provider,
    });

    if (statusResult.normalizedStatus === PaymentIntentStatus.SUCCEEDED) {
      const { intent: confirmed } = await this.confirmPayment(intent.intentId);
      return confirmed;
    }

    return intent;
  }

  /**
   * Get full details for an intent (Order, Attempts, Timeline, Instruction, Receipt)
   */
  async getIntentDetails(intentId: string) {
    const intent = await paymentIntentRepository.findById(intentId);
    if (!intent) return null;

    const order = await paymentOrderRepository.findByIntentId(intent.intentId);
    const attempts = await paymentAttemptRepository.findByIntentId(intent.intentId);
    const refunds = await paymentRefundRepository.findByIntentId(intent.intentId);

    const instruction = (intent.metadata?.instruction as PaymentInstruction) || {};

    return {
      intent,
      order,
      attempts,
      refunds,
      instruction,
    };
  }

  /**
   * Post Double-Entry Ledger Journal for Succeeded Payment
   */
  private async postLedgerJournal(intent: PaymentIntent): Promise<void> {
    try {
      const journalRef = `JRN-PAY-${intent.intentId}`;
      await doubleEntryItemRepository.create({
        journalId: journalRef,
        financialAccountId: 'fin_acc_1200',
        accountId: 'fin_acc_1200',
        accountCode: '1200',
        accountName: 'Payment Gateway Clearing Account',
        accountType: FinancialAccountType.ASSET,
        entryType: EntryType.DEBIT,
        amount: intent.amount,
        currency: intent.currency,
        referenceId: intent.intentId,
        referenceType: 'PAYMENT_GATEWAY',
        description: `Penerimaan Pembayaran Payment Intent ${intent.intentId}`,
      });

      await doubleEntryItemRepository.create({
        journalId: journalRef,
        financialAccountId: 'fin_acc_2000',
        accountId: 'fin_acc_2000',
        accountCode: '2000',
        accountName: 'User Wallet Obligation',
        accountType: FinancialAccountType.LIABILITY,
        entryType: EntryType.CREDIT,
        amount: intent.amount,
        currency: intent.currency,
        referenceId: intent.intentId,
        referenceType: 'PAYMENT_GATEWAY',
        description: `Kredit Saldo Masuk dari Payment Gateway ${intent.intentId}`,
      });
    } catch (err) {
      console.warn('[PaymentIntentService] Ledger journal posting skipped or logged:', err);
    }
  }
}

export const paymentIntentService = new PaymentIntentService();
