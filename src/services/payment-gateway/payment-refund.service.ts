import { paymentRefundRepository } from '../../repositories/payment-refund.repository';
import { paymentIntentRepository } from '../../repositories/payment-intent.repository';
import { paymentOrderRepository } from '../../repositories/payment-order.repository';
import {
  PaymentIntent,
  PaymentRefund,
  PaymentIntentStatus,
  PaymentOrderStatus,
  RefundStatus,
  PaymentErrorCode,
} from '../../types/payment-gateway';
import { PaymentStateMachine } from './payment-state-machine';
import { PaymentIdempotencyService } from './payment-idempotency.service';
import { PaymentProviderAdapterFactory } from './payment-provider-adapters/payment-provider-adapter.factory';
import { paymentProviderRepository } from '../../repositories/payment-provider.repository';
import { doubleEntryItemRepository } from '../../repositories/ledger-entry.repository';
import { FinancialAccountType, EntryType } from '../../types/double-entry';

export interface CreateRefundDTO {
  intentId: string;
  amount: number;
  reason?: string;
  requestedBy?: string;
  idempotencyKey?: string;
}

export class PaymentRefundService {
  /**
   * Execute full or partial refund with strict bounds check and double-entry ledger integration
   */
  async processRefund(dto: CreateRefundDTO): Promise<{
    refund: PaymentRefund;
    newIntentStatus: PaymentIntentStatus;
    remainingRefundableAmount: number;
  }> {
    const { intentId, amount, reason, requestedBy = 'ADMIN_SUPERVISOR', idempotencyKey } = dto;

    // 1. Idempotency Check
    if (idempotencyKey) {
      const { isReplay, existingRecord } = await PaymentIdempotencyService.checkOrRegisterKey({
        key: idempotencyKey,
        scope: 'PAYMENT_REFUND',
        payload: dto,
      });

      if (isReplay && existingRecord && existingRecord.responseBody) {
        return existingRecord.responseBody as any;
      }
    }

    // 2. Lock & Find Intent
    const releaseLock = await paymentIntentRepository.acquireLock(intentId);
    try {
      const intent = await paymentIntentRepository.findById(intentId);
      if (!intent) {
        const error: any = new Error(`PaymentIntent ${intentId} not found`);
        error.code = PaymentErrorCode.PAYMENT_NOT_FOUND;
        throw error;
      }

      if (
        intent.status !== PaymentIntentStatus.SUCCEEDED &&
        intent.status !== PaymentIntentStatus.PARTIALLY_REFUNDED
      ) {
        const error: any = new Error(
          `Cannot refund PaymentIntent in status '${intent.status}'. Only SUCCEEDED or PARTIALLY_REFUNDED can be refunded.`
        );
        error.code = PaymentErrorCode.PAYMENT_INVALID_TRANSITION;
        error.status = 422;
        throw error;
      }

      // 3. Validate Remaining Refundable Amount
      const currentRefunded = intent.refundedAmount || 0;
      const remaining = intent.amount - currentRefunded;

      if (amount <= 0 || amount > remaining) {
        const error: any = new Error(
          `Refund amount Rp ${amount.toLocaleString('id-ID')} exceeds remaining refundable limit of Rp ${remaining.toLocaleString('id-ID')}`
        );
        error.code = PaymentErrorCode.PAYMENT_REFUND_EXCEEDS_REMAINING;
        error.status = 400;
        throw error;
      }

      // 4. Call Provider Adapter Refund
      const provider = await paymentProviderRepository.findById(intent.selectedProviderId || 'PRV-TRIPAY');
      const adapter = PaymentProviderAdapterFactory.getAdapter(provider?.providerId || 'PRV-TRIPAY');

      const providerResult = await adapter.refundPayment({
        providerReference: (intent.metadata?.providerReference as string) || `REF-TRIPAY-${intent.intentId}`,
        amount,
        reason,
        provider: provider!,
      });

      // 5. Create Refund Record
      const refundId = `REF-${Date.now().toString().slice(-6)}${Math.floor(1000 + Math.random() * 9000)}`;
      const refund = await paymentRefundRepository.create({
        refundId,
        paymentIntentId: intent.intentId,
        paymentOrderId: intent.orderId,
        providerId: provider?.providerId,
        amount,
        currency: intent.currency,
        status: providerResult.status,
        providerReference: providerResult.providerRefundReference,
        reason: reason || 'Permintaan refund nasabah',
        requestedBy,
        completedAt: new Date().toISOString(),
        metadata: { ...providerResult.rawResponse },
      });

      // 6. Calculate New Status & Update Intent
      const newTotalRefunded = currentRefunded + amount;
      const newRemaining = intent.amount - newTotalRefunded;
      const newIntentStatus =
        newRemaining === 0 ? PaymentIntentStatus.REFUNDED : PaymentIntentStatus.PARTIALLY_REFUNDED;

      PaymentStateMachine.assertValidIntentTransition(intent.status, newIntentStatus, intent.intentId);

      await paymentIntentRepository.update(intent.id, {
        status: newIntentStatus,
        refundedAmount: newTotalRefunded,
      });

      const order = await paymentOrderRepository.findByIntentId(intent.intentId);
      if (order) {
        await paymentOrderRepository.update(order.id, {
          status:
            newIntentStatus === PaymentIntentStatus.REFUNDED
              ? PaymentOrderStatus.REFUNDED
              : PaymentOrderStatus.PARTIALLY_REFUNDED,
        });
      }

      // 7. Post Double-Entry Ledger Reversal Journal
      await this.postRefundLedgerJournal(intent, refund);

      const result = {
        refund,
        newIntentStatus,
        remainingRefundableAmount: newRemaining,
      };

      // 8. Save Idempotency
      if (idempotencyKey) {
        await PaymentIdempotencyService.saveResponse({
          key: idempotencyKey,
          scope: 'PAYMENT_REFUND',
          paymentIntentId: intent.intentId,
          responseStatus: 200,
          responseBody: result as any,
        });
      }

      return result;
    } finally {
      releaseLock();
    }
  }

  private async postRefundLedgerJournal(intent: PaymentIntent, refund: PaymentRefund): Promise<void> {
    try {
      const journalRef = `JRN-REF-${refund.refundId}`;
      await doubleEntryItemRepository.create({
        journalId: journalRef,
        financialAccountId: 'fin_acc_2000',
        accountId: 'fin_acc_2000',
        accountCode: '2000',
        accountName: 'User Wallet Obligation',
        accountType: FinancialAccountType.LIABILITY,
        entryType: EntryType.DEBIT,
        amount: refund.amount,
        currency: refund.currency,
        referenceId: refund.refundId,
        referenceType: 'PAYMENT_REFUND',
        description: `Debit Refund Pengguna ${refund.refundId} untuk Intent ${intent.intentId}`,
      });

      await doubleEntryItemRepository.create({
        journalId: journalRef,
        financialAccountId: 'fin_acc_1200',
        accountId: 'fin_acc_1200',
        accountCode: '1200',
        accountName: 'Payment Gateway Clearing Account',
        accountType: FinancialAccountType.ASSET,
        entryType: EntryType.CREDIT,
        amount: refund.amount,
        currency: refund.currency,
        referenceId: refund.refundId,
        referenceType: 'PAYMENT_REFUND',
        description: `Kredit Pengembalian Kas Gateway untuk Refund ${refund.refundId}`,
      });
    } catch (err) {
      console.warn('[PaymentRefundService] Ledger refund journal posting skipped:', err);
    }
  }
}

export const paymentRefundService = new PaymentRefundService();
