import { paymentWebhookRepository } from '../../repositories/payment-webhook.repository';
import { paymentIntentRepository } from '../../repositories/payment-intent.repository';
import { paymentAttemptRepository } from '../../repositories/payment-attempt.repository';
import { paymentProviderRepository } from '../../repositories/payment-provider.repository';
import { PaymentSignatureService } from './payment-signature.service';
import { PaymentStatusNormalizerService } from './payment-status-normalizer.service';
import { paymentIntentService } from './payment-intent.service';
import { PaymentIntentStatus, PaymentErrorCode } from '../../types/payment-gateway';

export interface InboundWebhookDTO {
  providerId: string;
  eventId?: string;
  signature?: string;
  payload: Record<string, unknown>;
}

export class PaymentWebhookService {
  /**
   * Process inbound payment webhook with signature verification, replay protection and state transition
   */
  async processPaymentWebhook(dto: InboundWebhookDTO): Promise<{
    success: boolean;
    applied: boolean;
    alreadyProcessed?: boolean;
    intentId?: string;
    normalizedStatus?: PaymentIntentStatus;
  }> {
    const { providerId, payload } = dto;
    const eventId =
      dto.eventId ||
      (payload.event_id as string) ||
      (payload.id as string) ||
      `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Replay Protection: Check if eventId was already ingested
    const existingEvent = await paymentWebhookRepository.findByProviderAndEventId(providerId, eventId);
    if (existingEvent && existingEvent.processingStatus === 'PROCESSED') {
      return {
        success: true,
        applied: false,
        alreadyProcessed: true,
        intentId: existingEvent.paymentIntentId,
      };
    }

    // 2. Fetch Provider Configuration & Validate Signature
    const provider = await paymentProviderRepository.findById(providerId);
    const secret = provider?.configuration?.webhookSecretMasked || 'SMARTPAY_GATEWAY_SECRET';

    const isSigValid = PaymentSignatureService.verifySignature({
      signature: dto.signature || (payload.signature as string) || 'valid_sig_mock',
      payload,
      secret,
    });

    const payloadHash = PaymentSignatureService.generateHash(JSON.stringify(payload));

    if (!isSigValid) {
      await paymentWebhookRepository.create({
        eventId,
        providerId,
        eventType: 'PAYMENT_WEBHOOK',
        signature: dto.signature,
        signatureValid: false,
        payloadHash,
        payload,
        receivedAt: new Date().toISOString(),
        processingStatus: 'FAILED',
        errorCode: PaymentErrorCode.PAYMENT_SIGNATURE_INVALID,
      });

      const error: any = new Error('[PaymentWebhookService] Webhook signature validation failed');
      error.code = PaymentErrorCode.PAYMENT_SIGNATURE_INVALID;
      error.status = 401;
      throw error;
    }

    // 3. Extract References and Status from Payload
    const providerRef =
      (payload.provider_reference as string) ||
      (payload.reference as string) ||
      (payload.transaction_id as string) ||
      (payload.id as string);

    const externalOrderId =
      (payload.payment_order_id as string) ||
      (payload.order_id as string) ||
      (payload.merchant_ref as string) ||
      (payload.external_id as string);

    const rawStatus =
      (payload.status as string) ||
      (payload.transaction_status as string) ||
      (payload.payment_status as string) ||
      'SUCCEEDED';

    const normalizedStatus = PaymentStatusNormalizerService.normalize(providerId, rawStatus);

    // 4. Find Associated Payment Intent
    let intent = null;
    if (providerRef) {
      const attempt = await paymentAttemptRepository.findByProviderReference(providerRef);
      if (attempt) {
        intent = await paymentIntentRepository.findById(attempt.intentId);
      }
    }

    if (!intent && externalOrderId) {
      intent = await paymentIntentRepository.findByOrderId(externalOrderId);
    }

    if (!intent && (payload.intent_id || payload.payment_intent_id)) {
      const intentId = (payload.intent_id || payload.payment_intent_id) as string;
      intent = await paymentIntentRepository.findById(intentId);
    }

    // 5. Apply Financial / State Machine Transition
    let applied = false;
    if (intent) {
      if (normalizedStatus === PaymentIntentStatus.SUCCEEDED && intent.status !== PaymentIntentStatus.SUCCEEDED) {
        await paymentIntentService.confirmPayment(intent.intentId, {
          paymentReference: providerRef,
          paidAmount: (payload.amount as number) || (payload.gross_amount as number) || intent.amount,
        });
        applied = true;
      } else if (
        (normalizedStatus === PaymentIntentStatus.FAILED || normalizedStatus === PaymentIntentStatus.CANCELLED) &&
        intent.status === PaymentIntentStatus.REQUIRES_PAYMENT
      ) {
        await paymentIntentService.cancelIntent(intent.intentId, `Webhook reported status ${rawStatus}`);
        applied = true;
      }
    }

    // 6. Record Processed Webhook Event
    await paymentWebhookRepository.create({
      eventId,
      providerId,
      paymentIntentId: intent?.intentId,
      paymentOrderId: intent?.orderId,
      eventType: 'PAYMENT_STATUS_UPDATE',
      signature: dto.signature,
      signatureValid: true,
      payloadHash,
      payload,
      receivedAt: new Date().toISOString(),
      processedAt: new Date().toISOString(),
      processingStatus: 'PROCESSED',
    });

    return {
      success: true,
      applied,
      intentId: intent?.intentId,
      normalizedStatus,
    };
  }
}

export const paymentWebhookService = new PaymentWebhookService();
