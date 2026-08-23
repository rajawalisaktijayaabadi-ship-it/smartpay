import { paymentIntentRepository } from '../../repositories/payment-intent.repository';
import { paymentOrderRepository } from '../../repositories/payment-order.repository';
import { paymentAttemptRepository } from '../../repositories/payment-attempt.repository';
import {
  PaymentIntentStatus,
  PaymentOrderStatus,
  PaymentAttemptStatus,
} from '../../types/payment-gateway';
import { PaymentStateMachine } from './payment-state-machine';

export class PaymentExpirationService {
  /**
   * Sweeps database for expired intents and transitions them to EXPIRED state
   */
  async sweepExpiredIntents(currentTime: Date = new Date()): Promise<{
    expiredCount: number;
    expiredIntentIds: string[];
  }> {
    const expiredIntents = await paymentIntentRepository.findExpiredIntents(currentTime);
    const expiredIntentIds: string[] = [];

    for (const intent of expiredIntents) {
      if (PaymentStateMachine.isValidIntentTransition(intent.status, PaymentIntentStatus.EXPIRED)) {
        const releaseLock = await paymentIntentRepository.acquireLock(intent.intentId);
        try {
          await paymentIntentRepository.update(intent.id, {
            status: PaymentIntentStatus.EXPIRED,
          });

          const order = await paymentOrderRepository.findByIntentId(intent.intentId);
          if (order && order.status === PaymentOrderStatus.PENDING) {
            await paymentOrderRepository.update(order.id, {
              status: PaymentOrderStatus.EXPIRED,
            });
          }

          const attempts = await paymentAttemptRepository.findByIntentId(intent.intentId);
          for (const att of attempts) {
            if (
              att.status === PaymentAttemptStatus.INITIATED ||
              att.status === PaymentAttemptStatus.PROCESSING
            ) {
              await paymentAttemptRepository.update(att.id, {
                status: PaymentAttemptStatus.EXPIRED,
              });
            }
          }

          expiredIntentIds.push(intent.intentId);
        } finally {
          releaseLock();
        }
      }
    }

    return {
      expiredCount: expiredIntentIds.length,
      expiredIntentIds,
    };
  }
}

export const paymentExpirationService = new PaymentExpirationService();
