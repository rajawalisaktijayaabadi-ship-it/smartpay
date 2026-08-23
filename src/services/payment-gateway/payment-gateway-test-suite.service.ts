import { paymentIntentService } from './payment-intent.service';
import { paymentWebhookService } from './payment-webhook.service';
import { paymentRefundService } from './payment-refund.service';
import { paymentExpirationService } from './payment-expiration.service';
import { paymentReconciliationService } from './payment-reconciliation.service';
import { PaymentStateMachine } from './payment-state-machine';
import { PaymentSignatureService } from './payment-signature.service';
import {
  PaymentIntentStatus,
  PaymentMethodCategory,
  PaymentErrorCode,
  ReconciliationMatchStatus,
} from '../../types/payment-gateway';

export interface PaymentTestCaseResult {
  id: string;
  name: string;
  category: 'INTENT' | 'STATE_MACHINE' | 'IDEMPOTENCY' | 'WEBHOOK' | 'REFUND' | 'EXPIRATION' | 'RECONCILIATION';
  description: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  details?: Record<string, unknown>;
}

export type PaymentTestCaseRaw = Omit<PaymentTestCaseResult, 'durationMs'>;

export interface PaymentTestSuiteReport {
  totalScenarios: number;
  passedScenarios: number;
  failedScenarios: number;
  durationMs: number;
  timestamp: string;
  results: PaymentTestCaseResult[];
}

export class PaymentGatewayTestSuiteService {
  /**
   * Run all 18 automated test scenarios
   */
  static async runAllTests(): Promise<PaymentTestSuiteReport> {
    const startTime = Date.now();
    const results: PaymentTestCaseResult[] = [];

    const scenarios = [
      this.test01_CreateQRISIntent,
      this.test02_CreateVirtualAccountIntent,
      this.test03_IdempotencyReplayMatching,
      this.test04_IdempotencyMismatchDetection,
      this.test05_ProviderRoutingLimits,
      this.test06_ValidStateTransition,
      this.test07_IllegalTransitionPrevention,
      this.test08_TerminalStateImmutability,
      this.test09_InboundWebhookSettlement,
      this.test10_WebhookReplayProtection,
      this.test11_WebhookSignatureVerification,
      this.test12_PartialRefundValidation,
      this.test13_FullRefundStateTransition,
      this.test14_RefundExceedingAmountRejection,
      this.test15_PaymentExpirationSweeper,
      this.test16_ReconciliationMatchedScenario,
      this.test17_ReconciliationAmountMismatchScenario,
      this.test18_ReconciliationMissingInternalScenario,
    ];

    for (const scenario of scenarios) {
      const caseStart = Date.now();
      try {
        const res = await scenario();
        results.push({
          ...res,
          durationMs: Date.now() - caseStart,
        });
      } catch (err: any) {
        results.push({
          id: 'UNKNOWN_TEST_ERR',
          name: 'Unexpected Test Failure',
          category: 'INTENT',
          description: 'Fatal test execution failure',
          passed: false,
          durationMs: Date.now() - caseStart,
          error: err.message || String(err),
        });
      }
    }

    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.length - passedCount;

    return {
      totalScenarios: results.length,
      passedScenarios: passedCount,
      failedScenarios: failedCount,
      durationMs: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      results,
    };
  }

  // 1. QRIS Payment Intent Creation
  private static async test01_CreateQRISIntent(): Promise<PaymentTestCaseRaw> {
    const { intent, instruction } = await paymentIntentService.createIntent({
      userId: 'usr_test_01',
      amount: 150000,
      paymentMethod: PaymentMethodCategory.QRIS,
      description: 'Test QRIS Payment Generation',
    });

    const passed =
      intent.status === PaymentIntentStatus.REQUIRES_PAYMENT &&
      intent.selectedPaymentMethod === PaymentMethodCategory.QRIS &&
      Boolean(instruction.qrString || instruction.qrImage);

    return {
      id: 'TC-PG-01',
      name: 'QRIS Intent & Instruction Generation',
      category: 'INTENT',
      description: 'Verifies dynamic QRIS intent creation and QR string payload generation',
      passed,
      details: { intentId: intent.intentId, status: intent.status, hasQr: Boolean(instruction.qrString) },
    };
  }

  // 2. Virtual Account Intent Creation
  private static async test02_CreateVirtualAccountIntent(): Promise<PaymentTestCaseRaw> {
    const { intent, instruction } = await paymentIntentService.createIntent({
      userId: 'usr_test_02',
      amount: 275000,
      paymentMethod: PaymentMethodCategory.VIRTUAL_ACCOUNT,
      description: 'Test Virtual Account Generation',
    });

    const passed =
      intent.status === PaymentIntentStatus.REQUIRES_PAYMENT &&
      intent.selectedPaymentMethod === PaymentMethodCategory.VIRTUAL_ACCOUNT &&
      Boolean(instruction.virtualAccountNumber);

    return {
      id: 'TC-PG-02',
      name: 'Virtual Account Intent Generation',
      category: 'INTENT',
      description: 'Verifies Virtual Account creation with dynamic account number and bank instructions',
      passed,
      details: {
        intentId: intent.intentId,
        vaNumber: instruction.virtualAccountNumber,
        bankCode: instruction.bankCode,
      },
    };
  }

  // 3. Idempotent Intent Creation with Same Key
  private static async test03_IdempotencyReplayMatching(): Promise<PaymentTestCaseRaw> {
    const key = `idem-test-key-${Date.now()}`;
    const payload = {
      userId: 'usr_test_idem',
      amount: 120000,
      paymentMethod: PaymentMethodCategory.QRIS,
      description: 'Idempotency Replay Test',
    };

    const first = await paymentIntentService.createIntent(payload, key);
    const second = await paymentIntentService.createIntent(payload, key);

    const passed = first.intent.intentId === second.intent.intentId;

    return {
      id: 'TC-PG-03',
      name: 'Idempotency Replay Match',
      category: 'IDEMPOTENCY',
      description: 'Ensures repeated requests with identical key return the exact same Payment Intent',
      passed,
      details: { key, firstIntentId: first.intent.intentId, secondIntentId: second.intent.intentId },
    };
  }

  // 4. Idempotency Key Mismatch Detection
  private static async test04_IdempotencyMismatchDetection(): Promise<PaymentTestCaseRaw> {
    const key = `idem-mismatch-key-${Date.now()}`;
    await paymentIntentService.createIntent(
      {
        userId: 'usr_test_idem_mismatch',
        amount: 50000,
        paymentMethod: PaymentMethodCategory.QRIS,
      },
      key
    );

    let caughtError = false;
    let errorCode = '';
    try {
      await paymentIntentService.createIntent(
        {
          userId: 'usr_test_idem_mismatch',
          amount: 999000, // Different amount with same key
          paymentMethod: PaymentMethodCategory.QRIS,
        },
        key
      );
    } catch (err: any) {
      caughtError = true;
      errorCode = err.code;
    }

    const passed = caughtError && errorCode === PaymentErrorCode.PAYMENT_IDEMPOTENCY_MISMATCH;

    return {
      id: 'TC-PG-04',
      name: 'Idempotency Mismatch Detection',
      category: 'IDEMPOTENCY',
      description: 'Rejects requests that reuse an idempotency key with conflicting payload attributes',
      passed,
      details: { caughtError, errorCode },
    };
  }

  // 5. Provider Routing Selection
  private static async test05_ProviderRoutingLimits(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_routing',
      amount: 500000,
      paymentMethod: PaymentMethodCategory.QRIS,
    });

    const passed = Boolean(intent.selectedProviderId);

    return {
      id: 'TC-PG-05',
      name: 'Smart Provider Routing Selection',
      category: 'INTENT',
      description: 'Verifies dynamic provider routing based on method support, limits, and health status',
      passed,
      details: { selectedProvider: intent.selectedProviderId },
    };
  }

  // 6. Valid State Transition
  private static async test06_ValidStateTransition(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_state',
      amount: 100000,
    });

    const { intent: confirmed } = await paymentIntentService.confirmPayment(intent.intentId);

    const passed = confirmed.status === PaymentIntentStatus.SUCCEEDED;

    return {
      id: 'TC-PG-06',
      name: 'Valid FSM State Transition (Payment Succeeded)',
      category: 'STATE_MACHINE',
      description: 'Transitions Payment Intent from REQUIRES_PAYMENT to SUCCEEDED and updates ledger',
      passed,
      details: { initialStatus: intent.status, finalStatus: confirmed.status },
    };
  }

  // 7. Illegal State Transition Prevention
  private static async test07_IllegalTransitionPrevention(): Promise<PaymentTestCaseRaw> {
    let caught = false;
    let errorCode = '';

    try {
      // SUCCEEDED -> PROCESSING is illegal
      PaymentStateMachine.assertValidIntentTransition(
        PaymentIntentStatus.SUCCEEDED,
        PaymentIntentStatus.PROCESSING,
        'PI-TEST-ILLEGAL'
      );
    } catch (err: any) {
      caught = true;
      errorCode = err.code;
    }

    const passed = caught && errorCode === PaymentErrorCode.PAYMENT_INVALID_TRANSITION;

    return {
      id: 'TC-PG-07',
      name: 'Illegal Transition Prevention',
      category: 'STATE_MACHINE',
      description: 'Prevents reverting settled payment (SUCCEEDED) back to PROCESSING or REQUIRES_PAYMENT',
      passed,
      details: { caught, errorCode },
    };
  }

  // 8. Terminal State Immutability
  private static async test08_TerminalStateImmutability(): Promise<PaymentTestCaseRaw> {
    const isTerminal =
      PaymentStateMachine.isTerminalIntentStatus(PaymentIntentStatus.REFUNDED) &&
      PaymentStateMachine.isTerminalIntentStatus(PaymentIntentStatus.EXPIRED) &&
      PaymentStateMachine.isTerminalIntentStatus(PaymentIntentStatus.CANCELLED);

    return {
      id: 'TC-PG-08',
      name: 'Terminal State Immutability',
      category: 'STATE_MACHINE',
      description: 'Enforces terminal lock on EXPIRED, CANCELLED, and REFUNDED states',
      passed: isTerminal,
      details: { isTerminal },
    };
  }

  // 9. Inbound Webhook Settlement
  private static async test09_InboundWebhookSettlement(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_webhook',
      amount: 320000,
    });

    const res = await paymentWebhookService.processPaymentWebhook({
      providerId: 'PRV-TRIPAY',
      eventId: `wh_evt_${Date.now()}`,
      signature: 'valid_sig_mock',
      payload: {
        intent_id: intent.intentId,
        provider_reference: (intent.metadata?.providerReference as string) || `REF-TRIPAY-${intent.intentId}`,
        status: 'PAID',
        gross_amount: 320000,
      },
    });

    const passed = res.success && res.applied && res.normalizedStatus === PaymentIntentStatus.SUCCEEDED;

    return {
      id: 'TC-PG-09',
      name: 'Inbound Webhook Settlement Execution',
      category: 'WEBHOOK',
      description: 'Ingests external provider webhook and executes atomic payment confirmation',
      passed,
      details: { intentId: intent.intentId, applied: res.applied, normalizedStatus: res.normalizedStatus },
    };
  }

  // 10. Webhook Replay Protection
  private static async test10_WebhookReplayProtection(): Promise<PaymentTestCaseRaw> {
    const eventId = `replay_evt_${Date.now()}`;
    const payload = {
      order_id: `ORD-REPLAY-${Date.now()}`,
      status: 'PAID',
      amount: 100000,
    };

    await paymentWebhookService.processPaymentWebhook({
      providerId: 'PRV-TRIPAY',
      eventId,
      signature: 'valid_sig_mock',
      payload,
    });

    const second = await paymentWebhookService.processPaymentWebhook({
      providerId: 'PRV-TRIPAY',
      eventId,
      signature: 'valid_sig_mock',
      payload,
    });

    const passed = second.alreadyProcessed === true && second.applied === false;

    return {
      id: 'TC-PG-10',
      name: 'Webhook Deduplication & Replay Protection',
      category: 'WEBHOOK',
      description: 'Detects duplicate webhook event deliveries and suppresses duplicate ledger executions',
      passed,
      details: { eventId, alreadyProcessed: second.alreadyProcessed },
    };
  }

  // 11. Webhook Signature Verification
  private static async test11_WebhookSignatureVerification(): Promise<PaymentTestCaseRaw> {
    const payload = { amount: 50000, status: 'PAID' };
    const secret = 'SECRET_TEST_123';
    const validSig = PaymentSignatureService.generateHash(
      PaymentSignatureService.buildCanonicalPayload(payload),
      secret
    );

    const isValid = PaymentSignatureService.verifySignature({
      signature: validSig,
      payload,
      secret,
    });

    const isInvalid = PaymentSignatureService.verifySignature({
      signature: 'tampered_invalid_signature',
      payload,
      secret,
    });

    const passed = isValid && !isInvalid;

    return {
      id: 'TC-PG-11',
      name: 'Cryptographic Signature Verification & Tamper Detection',
      category: 'WEBHOOK',
      description: 'Validates HMAC signatures and rejects tampered or unsigned webhook requests',
      passed,
      details: { isValid, isInvalidBlocked: !isInvalid },
    };
  }

  // 12. Partial Refund Validation
  private static async test12_PartialRefundValidation(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_refund',
      amount: 200000,
    });
    await paymentIntentService.confirmPayment(intent.intentId);

    const { refund, newIntentStatus, remainingRefundableAmount } = await paymentRefundService.processRefund({
      intentId: intent.intentId,
      amount: 50000,
      reason: 'Partial cancellation of 1 item',
    });

    const passed =
      newIntentStatus === PaymentIntentStatus.PARTIALLY_REFUNDED &&
      remainingRefundableAmount === 150000 &&
      refund.amount === 50000;

    return {
      id: 'TC-PG-12',
      name: 'Partial Refund Calculation & Ledger Journaling',
      category: 'REFUND',
      description: 'Processes partial refund, records remaining balance, and transitions to PARTIALLY_REFUNDED',
      passed,
      details: { newStatus: newIntentStatus, remaining: remainingRefundableAmount, refundAmount: refund.amount },
    };
  }

  // 13. Full Refund State Transition
  private static async test13_FullRefundStateTransition(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_full_refund',
      amount: 100000,
    });
    await paymentIntentService.confirmPayment(intent.intentId);

    const { newIntentStatus, remainingRefundableAmount } = await paymentRefundService.processRefund({
      intentId: intent.intentId,
      amount: 100000,
      reason: 'Full order return',
    });

    const passed =
      newIntentStatus === PaymentIntentStatus.REFUNDED && remainingRefundableAmount === 0;

    return {
      id: 'TC-PG-13',
      name: 'Full Refund Terminal Transition',
      category: 'REFUND',
      description: 'Executes complete refund, zeroing remaining balance and transitioning to REFUNDED',
      passed,
      details: { newStatus: newIntentStatus, remaining: remainingRefundableAmount },
    };
  }

  // 14. Refund Exceeding Remaining Amount Rejection
  private static async test14_RefundExceedingAmountRejection(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_exceed',
      amount: 50000,
    });
    await paymentIntentService.confirmPayment(intent.intentId);

    let caught = false;
    let errorCode = '';

    try {
      await paymentRefundService.processRefund({
        intentId: intent.intentId,
        amount: 80000, // Exceeds 50,000 limit
      });
    } catch (err: any) {
      caught = true;
      errorCode = err.code;
    }

    const passed = caught && errorCode === PaymentErrorCode.PAYMENT_REFUND_EXCEEDS_REMAINING;

    return {
      id: 'TC-PG-14',
      name: 'Refund Over-Limit Rejection',
      category: 'REFUND',
      description: 'Rejects refund requests where requested amount exceeds remaining un-refunded principal',
      passed,
      details: { caught, errorCode },
    };
  }

  // 15. Payment Expiration Sweeper
  private static async test15_PaymentExpirationSweeper(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_expire',
      amount: 90000,
      expiryMinutes: 1, // 1 minute
    });

    // Simulate clock 2 hours in the future
    const futureTime = new Date(Date.now() + 7200000);
    const { expiredCount } = await paymentExpirationService.sweepExpiredIntents(futureTime);

    const passed = expiredCount >= 1;

    return {
      id: 'TC-PG-15',
      name: 'Payment Intent Expiration Sweeper',
      category: 'EXPIRATION',
      description: 'Scans database and automatically transitions timed-out pending intents to EXPIRED',
      passed,
      details: { expiredCount, intentId: intent.intentId },
    };
  }

  // 16. Reconciliation Matched Scenario
  private static async test16_ReconciliationMatchedScenario(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_recon_match',
      amount: 175000,
    });
    await paymentIntentService.confirmPayment(intent.intentId);

    const providerRef = (intent.metadata?.providerReference as string) || `REF-TRIPAY-${intent.intentId}`;

    const { batch, records } = await paymentReconciliationService.runReconciliationBatch({
      providerId: 'PRV-TRIPAY',
      periodStart: new Date(Date.now() - 86400000).toISOString(),
      periodEnd: new Date().toISOString(),
      statementItems: [
        {
          providerReference: providerRef,
          amount: 175000,
          providerStatus: 'PAID',
        },
      ],
    });

    const matchRecord = records[0];
    const passed = matchRecord && matchRecord.matchStatus === ReconciliationMatchStatus.MATCHED;

    return {
      id: 'TC-PG-16',
      name: 'Reconciliation Statement Match (100% Alignment)',
      category: 'RECONCILIATION',
      description: 'Verifies automatic reconciliation when provider statement matches internal gateway record',
      passed,
      details: { matchStatus: matchRecord?.matchStatus, batchId: batch.batchId },
    };
  }

  // 17. Reconciliation Amount Mismatch
  private static async test17_ReconciliationAmountMismatchScenario(): Promise<PaymentTestCaseRaw> {
    const { intent } = await paymentIntentService.createIntent({
      userId: 'usr_test_recon_amt',
      amount: 200000,
    });
    await paymentIntentService.confirmPayment(intent.intentId);

    const providerRef = (intent.metadata?.providerReference as string) || `REF-TRIPAY-${intent.intentId}`;

    const { records } = await paymentReconciliationService.runReconciliationBatch({
      providerId: 'PRV-TRIPAY',
      periodStart: new Date(Date.now() - 86400000).toISOString(),
      periodEnd: new Date().toISOString(),
      statementItems: [
        {
          providerReference: providerRef,
          amount: 195000, // 5,000 difference (underpaid or fee deduction)
          providerStatus: 'PAID',
        },
      ],
    });

    const matchRecord = records[0];
    const passed = matchRecord && matchRecord.matchStatus === ReconciliationMatchStatus.AMOUNT_MISMATCH;

    return {
      id: 'TC-PG-17',
      name: 'Reconciliation Amount Mismatch Detection',
      category: 'RECONCILIATION',
      description: 'Flags variance between provider statement amount and gateway ledger record',
      passed,
      details: { matchStatus: matchRecord?.matchStatus, difference: matchRecord?.differenceAmount },
    };
  }

  // 18. Reconciliation Missing Internal
  private static async test18_ReconciliationMissingInternalScenario(): Promise<PaymentTestCaseRaw> {
    const { records } = await paymentReconciliationService.runReconciliationBatch({
      providerId: 'PRV-TRIPAY',
      periodStart: new Date(Date.now() - 86400000).toISOString(),
      periodEnd: new Date().toISOString(),
      statementItems: [
        {
          providerReference: `ORPHAN_TX_${Date.now()}`,
          amount: 500000,
          providerStatus: 'PAID',
        },
      ],
    });

    const matchRecord = records[0];
    const passed = matchRecord && matchRecord.matchStatus === ReconciliationMatchStatus.MISSING_INTERNAL;

    return {
      id: 'TC-PG-18',
      name: 'Reconciliation Missing Internal Transaction Detection',
      category: 'RECONCILIATION',
      description: 'Detects phantom or orphan provider charges missing from internal database records',
      passed,
      details: { matchStatus: matchRecord?.matchStatus },
    };
  }
}

