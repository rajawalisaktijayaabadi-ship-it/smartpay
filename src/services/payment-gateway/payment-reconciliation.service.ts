import { paymentReconciliationRepository } from '../../repositories/payment-reconciliation.repository';
import { paymentIntentRepository } from '../../repositories/payment-intent.repository';
import { paymentAttemptRepository } from '../../repositories/payment-attempt.repository';
import {
  PaymentReconciliation,
  ReconciliationBatch,
  ReconciliationMatchStatus,
  ReconciliationBatchStatus,
  PaymentProviderEnvironment,
  PaymentIntentStatus,
} from '../../types/payment-gateway';

export interface ProviderStatementItem {
  providerReference: string;
  internalReference?: string;
  providerPaymentId?: string;
  amount: number;
  providerStatus: string;
  settlementDate?: string;
  fee?: number;
  metadata?: Record<string, unknown>;
}

export interface RunReconciliationDTO {
  providerId: string;
  periodStart: string;
  periodEnd: string;
  environment?: PaymentProviderEnvironment;
  statementItems: ProviderStatementItem[];
}

export class PaymentReconciliationService {
  /**
   * Run full batch reconciliation between provider statement items and internal gateway database
   */
  async runReconciliationBatch(dto: RunReconciliationDTO): Promise<{
    batch: ReconciliationBatch;
    records: PaymentReconciliation[];
  }> {
    const { providerId, periodStart, periodEnd, environment = PaymentProviderEnvironment.SANDBOX, statementItems } = dto;
    const batchId = `BAT-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

    const batch = await paymentReconciliationRepository.createBatch({
      batchId,
      providerId,
      environment,
      periodStart,
      periodEnd,
      totalRecords: statementItems.length,
      matchedRecords: 0,
      mismatchRecords: 0,
      missingRecords: 0,
      status: ReconciliationBatchStatus.PROCESSING,
      startedAt: new Date().toISOString(),
    });

    const records: PaymentReconciliation[] = [];
    let matchedCount = 0;
    let mismatchCount = 0;
    let missingCount = 0;

    for (const item of statementItems) {
      // Look up internally by provider reference or order ID
      let attempt = await paymentAttemptRepository.findByProviderReference(item.providerReference);
      let intent = null;

      if (attempt) {
        intent = await paymentIntentRepository.findById(attempt.intentId);
      } else if (item.internalReference) {
        intent = await paymentIntentRepository.findByOrderId(item.internalReference);
        if (!intent) {
          intent = await paymentIntentRepository.findById(item.internalReference);
        }
      }

      let matchStatus: ReconciliationMatchStatus;
      let internalAmount = 0;
      let internalStatus = 'NOT_FOUND';
      let differenceAmount = 0;
      let resolved = false;
      let resolution = undefined;

      if (!intent) {
        // Record exists in statement, missing in our DB
        matchStatus = ReconciliationMatchStatus.MISSING_INTERNAL;
        missingCount++;
        differenceAmount = -item.amount;
      } else {
        internalAmount = intent.amount;
        internalStatus = intent.status;
        differenceAmount = internalAmount - item.amount;

        const isStatusMatching =
          (intent.status === PaymentIntentStatus.SUCCEEDED &&
            (item.providerStatus === 'PAID' || item.providerStatus === 'SETTLEMENT' || item.providerStatus === 'SUCCESS')) ||
          (intent.status === PaymentIntentStatus.EXPIRED && item.providerStatus === 'EXPIRED') ||
          (intent.status === PaymentIntentStatus.CANCELLED && item.providerStatus === 'CANCELLED');

        if (differenceAmount !== 0) {
          matchStatus = ReconciliationMatchStatus.AMOUNT_MISMATCH;
          mismatchCount++;
        } else if (!isStatusMatching) {
          matchStatus = ReconciliationMatchStatus.STATUS_MISMATCH;
          mismatchCount++;
        } else {
          matchStatus = ReconciliationMatchStatus.MATCHED;
          matchedCount++;
          resolved = true;
          resolution = 'Auto-reconciled with exact amount and status match';
        }
      }

      const recRecord = await paymentReconciliationRepository.create({
        reconciliationId: `REC-${Date.now().toString().slice(-6)}${Math.floor(1000 + Math.random() * 9000)}`,
        batchId,
        providerId,
        paymentIntentId: intent?.intentId,
        paymentOrderId: intent?.orderId,
        paymentAttemptId: attempt?.attemptId,
        internalReference: intent?.orderId || item.internalReference || 'UNKNOWN',
        providerReference: item.providerReference,
        internalAmount,
        providerAmount: item.amount,
        internalStatus,
        providerStatus: item.providerStatus,
        matchStatus,
        differenceAmount,
        reconciliationDate: new Date().toISOString(),
        resolved,
        resolution,
        resolvedBy: resolved ? 'AUTO_RECON_WORKER' : undefined,
        resolvedAt: resolved ? new Date().toISOString() : undefined,
      });

      records.push(recRecord);
    }

    // Complete batch record
    const updatedBatch = await paymentReconciliationRepository.updateBatch(batch.id, {
      totalRecords: records.length,
      matchedRecords: matchedCount,
      mismatchRecords: mismatchCount,
      missingRecords: missingCount,
      status: ReconciliationBatchStatus.COMPLETED,
      completedAt: new Date().toISOString(),
    });

    return {
      batch: updatedBatch,
      records,
    };
  }

  /**
   * Manually resolve reconciliation discrepancy
   */
  async resolveDiscrepancy(params: {
    reconciliationId: string;
    resolvedBy: string;
    resolutionNote: string;
    actionTaken: 'ACCEPT_PROVIDER' | 'ADJUST_INTERNAL' | 'WRITE_OFF';
  }): Promise<PaymentReconciliation> {
    const { reconciliationId, resolvedBy, resolutionNote, actionTaken } = params;
    const record = await paymentReconciliationRepository.findById(reconciliationId);
    if (!record) {
      throw new Error(`Reconciliation record ${reconciliationId} not found`);
    }

    const updated = await paymentReconciliationRepository.update(record.id, {
      resolved: true,
      resolvedBy,
      resolvedAt: new Date().toISOString(),
      resolution: `Action: ${actionTaken} | Note: ${resolutionNote}`,
    });

    return updated;
  }
}

export const paymentReconciliationService = new PaymentReconciliationService();
