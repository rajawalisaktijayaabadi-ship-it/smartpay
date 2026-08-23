import { transactionRepository } from '../../repositories/transaction.repository';
import { providerAdapterFactory } from './provider-adapters/provider-adapter.factory';
import { transactionStateMachine } from './transaction-state-machine';
import { Transaction, TransactionStatus, TransactionEventType } from '../../types/transaction';
import { logger } from '../../utils/logger/logger';

export interface RecoverySummary {
  scannedCount: number;
  recoveredSuccess: number;
  recoveredFailed: number;
  remainedPending: number;
  errors: Array<{ transactionId: string; error: string }>;
}

export class TransactionRecoveryService {
  /**
   * Run background recovery loop on stuck or pending transactions
   */
  async runRecoverySweep(stuckThresholdMs = 60000): Promise<RecoverySummary> {
    const stuckList = await transactionRepository.findStuckTransactions(stuckThresholdMs);
    const summary: RecoverySummary = {
      scannedCount: stuckList.length,
      recoveredSuccess: 0,
      recoveredFailed: 0,
      remainedPending: 0,
      errors: [],
    };

    logger.info(`Starting transaction recovery sweep: ${stuckList.length} stuck candidates found`);

    for (const trx of stuckList) {
      try {
        const result = await this.recoverSingleTransaction(trx);
        if (result.status === TransactionStatus.SUCCESS) summary.recoveredSuccess++;
        else if (result.status === TransactionStatus.FAILED) summary.recoveredFailed++;
        else summary.remainedPending++;
      } catch (err) {
        summary.errors.push({
          transactionId: trx.transactionId,
          error: (err as Error).message,
        });
      }
    }

    return summary;
  }

  /**
   * Inquire upstream provider and resolve status
   */
  async recoverSingleTransaction(trx: Transaction): Promise<Transaction> {
    const unlock = await transactionRepository.acquireLock(trx.transactionId);

    try {
      const adapter = providerAdapterFactory.getAdapter(trx.providerId);
      logger.info('Performing recovery status inquiry with provider', {
        transactionId: trx.transactionId,
        providerId: trx.providerId,
        ref: trx.providerReference,
      });

      const inquiryResult = await adapter.checkStatus(trx.transactionId, trx.providerReference);

      if (inquiryResult.status === TransactionStatus.SUCCESS) {
        const { updatedFields } = await transactionStateMachine.transition(
          trx,
          TransactionStatus.SUCCESS,
          {
            message: `Status dipulihkan melalui Inquiry Otomatis. Ref: ${inquiryResult.providerReference}`,
            source: 'RECOVERY_WORKER',
            actorType: 'WORKER',
            eventType: TransactionEventType.INQUIRY_RESULT,
            metadata: {
              sn: inquiryResult.serialNumber,
              providerRef: inquiryResult.providerReference,
            },
          }
        );

        return transactionRepository.update(trx.id, {
          ...updatedFields,
          providerReference: inquiryResult.providerReference || trx.providerReference,
          metadata: {
            ...trx.metadata,
            sn: inquiryResult.serialNumber || trx.metadata?.sn,
            recoveredAt: new Date().toISOString(),
          },
        });
      } else if (inquiryResult.status === TransactionStatus.FAILED) {
        const { updatedFields } = await transactionStateMachine.transition(
          trx,
          TransactionStatus.FAILED,
          {
            message: `Status gagal dikonfirmasi melalui Inquiry Otomatis. ${inquiryResult.errorMessage || ''}`,
            source: 'RECOVERY_WORKER',
            actorType: 'WORKER',
            eventType: TransactionEventType.INQUIRY_RESULT,
            metadata: { errorCode: inquiryResult.errorCode },
          }
        );

        return transactionRepository.update(trx.id, {
          ...updatedFields,
          metadata: {
            ...trx.metadata,
            recoveredAt: new Date().toISOString(),
          },
        });
      }

      return trx;
    } finally {
      unlock();
    }
  }
}

export const transactionRecoveryService = new TransactionRecoveryService();
