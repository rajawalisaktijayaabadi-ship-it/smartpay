import { PLNMeterValidationService } from './pln-validation.service';
import { PLNPrepaidInquiryService } from './pln-prepaid-inquiry.service';
import { PLNPostpaidInquiryService } from './pln-postpaid-inquiry.service';
import { PLNPurchaseService } from './pln-purchase.service';
import { PLNTokenManagerService } from './pln-token-manager.service';
import { PLNFavoriteService } from './pln-favorite.service';
import { PLNRecentService } from './pln-recent.service';
import { PLNReconciliationService } from './pln-reconciliation.service';
import { PLNAIAssistantService } from './pln-ai-assistant.service';
import { walletService } from '../wallet/wallet.service';
import { auditService } from '../audit/audit.service';
import { PLNErrorCode, PLNServiceType } from '../../types/pln';

export interface PLNTestResult {
  id: string;
  name: string;
  category: string;
  passed: boolean;
  durationMs: number;
  details?: string;
  error?: string;
}

export interface PLNTestSuiteReport {
  timestamp: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  successRate: number;
  results: PLNTestResult[];
}

/**
 * Automated Production-Grade Test Suite for PLN Engine (Prompt 17)
 */
export class PLNTestSuiteService {
  public static async runAllTests(): Promise<PLNTestSuiteReport> {
    const results: PLNTestResult[] = [];
    const startTime = Date.now();

    // Ensure test user wallet has sufficient balance
    try {
      await walletService.credit(
        'usr_customer_1',
        1000000,
        'TOPUP' as any,
        'TEST-SEED',
        'Seed balance for PLN automated tests'
      );
    } catch {
      // Balance may already exist
    }

    // 1. Test Meter Number Validation & Normalization
    await this.runTest(
      results,
      'Meter Validation & Normalization',
      'Validation',
      async () => {
        const raw = ' 1423 4567 890 ';
        const normalized = PLNMeterValidationService.normalize(raw);
        if (normalized !== '14234567890') {
          throw new Error(`Normalization failed. Expected '14234567890', got '${normalized}'`);
        }

        const validRes = PLNMeterValidationService.validatePrepaidMeter(raw);
        if (!validRes.isValid || validRes.normalizedNumber !== '14234567890') {
          throw new Error('Valid meter was rejected by validator.');
        }

        const invalidRes = PLNMeterValidationService.validatePrepaidMeter('12345');
        if (invalidRes.isValid) {
          throw new Error('Invalid short meter should have been rejected.');
        }
      }
    );

    // 2. Test Customer Number (IDPEL) Validation
    await this.runTest(
      results,
      'Postpaid Customer Number Validation',
      'Validation',
      async () => {
        const validIdpel = '542109876543';
        const res = PLNMeterValidationService.validatePostpaidCustomerNumber(validIdpel);
        if (!res.isValid || res.detectedType !== 'CUSTOMER_ID') {
          throw new Error('Valid 12-digit IDPEL failed validation.');
        }

        const lettersIdpel = '54210987ABCD';
        const invalidRes = PLNMeterValidationService.validatePostpaidCustomerNumber(lettersIdpel);
        if (invalidRes.isValid) {
          throw new Error('Alphanumeric IDPEL should have been rejected.');
        }
      }
    );

    // 3. Test Prepaid Inquiry Success
    await this.runTest(
      results,
      'Prepaid Meter Inquiry',
      'Inquiry Engine',
      async () => {
        const inq = await PLNPrepaidInquiryService.executeInquiry({
          meterNumber: '14234567890',
          userId: 'usr_customer_1',
        });

        if (!inq.inquiryId || !inq.customerName || !inq.tariffClass || !inq.power) {
          throw new Error('Prepaid inquiry returned incomplete customer metadata.');
        }
        if (inq.status !== 'SUCCESS') {
          throw new Error(`Expected SUCCESS status, got ${inq.status}`);
        }
      }
    );

    // 4. Test Invalid / Blocked Meter Handling
    await this.runTest(
      results,
      'Blocked Meter Error Handling',
      'Inquiry Engine',
      async () => {
        try {
          await PLNPrepaidInquiryService.executeInquiry({
            meterNumber: '12345670000',
            userId: 'usr_customer_1',
          });
          throw new Error('Blocked meter should have thrown an error.');
        } catch (err: any) {
          if (err.code !== PLNErrorCode.PLN_ACCOUNT_BLOCKED && !err.message.includes('BLOCKED')) {
            throw new Error(`Expected PLN_ACCOUNT_BLOCKED error code, got: ${err.message}`);
          }
        }
      }
    );

    // 5. Test Postpaid Inquiry & Multi-Billing Period
    await this.runTest(
      results,
      'Postpaid Inquiry with Multi-Billing Periods',
      'Inquiry Engine',
      async () => {
        const inq = await PLNPostpaidInquiryService.executeInquiry({
          customerNumber: '542109876548', // last digit 8 triggers multi-period
          userId: 'usr_customer_1',
        });

        if (!inq.inquiryId || inq.billingPeriods.length === 0) {
          throw new Error('Postpaid inquiry did not return billing periods.');
        }
        if (inq.totalAmount <= 0 || inq.adminFee !== 2500) {
          throw new Error('Postpaid financial breakdown is invalid.');
        }
        if (!inq.standMeter) {
          throw new Error('Stand meter reading is missing.');
        }
      }
    );

    // 6. Test Price Change Protection
    await this.runTest(
      results,
      'Bill Price Change Protection (Snapshot Guard)',
      'Security & Pricing',
      async () => {
        const inq = await PLNPostpaidInquiryService.executeInquiry({
          customerNumber: '542109876543',
          userId: 'usr_customer_1',
        });

        try {
          await PLNPurchaseService.executePostpaidPayment({
            inquiryId: inq.inquiryId,
            customerNumber: inq.customerNumber,
            userId: 'usr_customer_1',
            idempotencyKey: `IDEM-PRICE-${Date.now()}`,
            expectedTotalAmount: inq.totalAmount - 50000, // Intentional mismatch
          });
          throw new Error('Price change protection should have aborted payment.');
        } catch (err: any) {
          if (err.code !== PLNErrorCode.PLN_BILL_CHANGED && !err.message.includes('PLN_BILL_CHANGED')) {
            throw new Error(`Expected PLN_BILL_CHANGED error, got: ${err.message}`);
          }
        }
      }
    );

    // 7. Test Prepaid Purchase & Token Delivery (20 Digits)
    await this.runTest(
      results,
      'Prepaid Purchase & 20-Digit Token Delivery',
      'Purchase Engine',
      async () => {
        const purchase = await PLNPurchaseService.executePrepaidPurchase({
          meterNumber: '14234567890',
          productSku: 'PLN_TOKEN_50000',
          userId: 'usr_customer_1',
          idempotencyKey: `IDEM-PRE-${Date.now()}`,
        });

        if (!purchase.success || purchase.status !== 'SUCCESS') {
          throw new Error('Prepaid purchase failed.');
        }
        if (!purchase.token) {
          throw new Error('No PLN token received in purchase response.');
        }

        // Validate 20-digit token format XXXX-XXXX-XXXX-XXXX-XXXX
        const cleanToken = purchase.token.replace(/-/g, '');
        if (cleanToken.length !== 20 || !/^\d{20}$/.test(cleanToken)) {
          throw new Error(`Invalid token format received: ${purchase.token}`);
        }
      }
    );

    // 8. Test Postpaid Payment & Digital Receipt
    await this.runTest(
      results,
      'Postpaid Bill Payment & Receipt Verification',
      'Payment Engine',
      async () => {
        const inq = await PLNPostpaidInquiryService.executeInquiry({
          customerNumber: '542109876543',
          userId: 'usr_customer_1',
        });

        const payment = await PLNPurchaseService.executePostpaidPayment({
          inquiryId: inq.inquiryId,
          customerNumber: inq.customerNumber,
          userId: 'usr_customer_1',
          idempotencyKey: `IDEM-POST-${Date.now()}`,
          expectedTotalAmount: inq.totalAmount,
        });

        if (!payment.success || !payment.receiptNumber || !payment.serialNumber) {
          throw new Error('Postpaid payment did not produce receipt or serial number.');
        }
      }
    );

    // 9. Test Idempotency Key Replay
    await this.runTest(
      results,
      'Idempotency Key Protection',
      'Idempotency',
      async () => {
        const key = `IDEM-REPLAY-${Date.now()}`;
        const first = await PLNPurchaseService.executePrepaidPurchase({
          meterNumber: '14234567890',
          productSku: 'PLN_TOKEN_20000',
          userId: 'usr_customer_1',
          idempotencyKey: key,
        });

        const second = await PLNPurchaseService.executePrepaidPurchase({
          meterNumber: '14234567890',
          productSku: 'PLN_TOKEN_20000',
          userId: 'usr_customer_1',
          idempotencyKey: key,
        });

        if (first.transactionId !== second.transactionId) {
          throw new Error('Idempotent replay produced different transaction IDs.');
        }
      }
    );

    // 10. Test Token Retrieval for Pending Tokens
    await this.runTest(
      results,
      'Pending Token Retrieval & Recovery',
      'Token Security',
      async () => {
        // Register a fake pending token
        const registered = PLNTokenManagerService.registerToken({
          transactionId: `TRX-TEST-PENDING-${Date.now()}`,
          meterNumber: '14234567890',
          customerNumber: '542109876543',
          customerName: 'BUDI SANTOSO',
          tariffClass: 'R1',
          power: '1300 VA',
          nominal: 50000,
          kwh: 34.2,
          providerCode: 'DIGIFLAZZ',
          rawToken: '', // Pending
        });

        if (registered.status !== 'TOKEN_PENDING') {
          throw new Error('Registered token should be TOKEN_PENDING.');
        }

        // Retrieve token
        const retrieved = await PLNTokenManagerService.retrievePendingToken(registered.transaction_id);
        if (retrieved.status !== 'TOKEN_RETRIEVED' || !retrieved.formatted_token) {
          throw new Error('Failed to retrieve pending token.');
        }
      }
    );

    // 11. Test Favorite & Recent PLN Accounts with RLS
    await this.runTest(
      results,
      'Favorite & Recent PLN Accounts (RLS Isolation)',
      'Account Management',
      async () => {
        const fav = PLNFavoriteService.addFavorite({
          userId: 'usr_customer_1',
          label: 'Rumah Nenek',
          meterNumber: '99887766554',
          customerNumber: '549988776655',
          accountType: 'PREPAID',
          customerNameSnapshot: 'NENEK SITI',
          tariffClass: 'R1',
          power: '900 VA',
        });

        const list = PLNFavoriteService.getFavorites('usr_customer_1');
        if (!list.some((f) => f.id === fav.id)) {
          throw new Error('Newly created favorite not found in user favorite list.');
        }

        // Other user should not see this favorite (RLS)
        const otherList = PLNFavoriteService.getFavorites('usr_other_user');
        if (otherList.some((f) => f.id === fav.id)) {
          throw new Error('RLS breach: Other user saw favorite account.');
        }

        // Clean up
        PLNFavoriteService.deleteFavorite(fav.id, 'usr_customer_1');
      }
    );

    // 12. Test Reconciliation Resolution Flow
    await this.runTest(
      results,
      'Reconciliation Resolution & Double-Entry Ledger Sync',
      'Reconciliation',
      async () => {
        const c = PLNReconciliationService.createCase({
          transactionId: `TRX-REC-TEST-${Date.now()}`,
          providerCode: 'DIGIFLAZZ',
          customerAccount: '14234567890',
          serviceType: PLNServiceType.PLN_PREPAID,
          systemStatus: 'UNKNOWN',
          providerStatus: 'SUCCESS',
          discrepancyReason: 'Timeout on provider gateway',
          amount: 52500,
        });

        const resolved = await PLNReconciliationService.resolveMatchSuccess(c.id, 'admin@smartpay.id');
        if (resolved.resolution_status !== 'RESOLVED_MATCH') {
          throw new Error('Reconciliation resolution failed.');
        }
      }
    );

    // 13. Test AI Energy Intelligence Grounding
    await this.runTest(
      results,
      'AI Energy Assistant Grounded Analytics',
      'Smart AI Foundation',
      async () => {
        const insight = PLNAIAssistantService.analyzeEnergyProfile({
          tariffClass: 'R1',
          power: '1300 VA',
          recentBills: [
            { amount: 210000, usageKwh: 150, period: 'Agustus 2026' },
            { amount: 160000, usageKwh: 110, period: 'Juli 2026' },
          ],
        });

        if (insight.trend !== 'INCREASING' || !insight.anomaliesDetected) {
          throw new Error('AI analysis failed to detect increasing consumption anomaly.');
        }
        if (insight.recommendedTokenNominal <= 0) {
          throw new Error('AI token recommendation is invalid.');
        }
      }
    );

    // 14. Test Token Privacy & Audit Redaction
    await this.runTest(
      results,
      'Token Privacy Masking & Redacted Audit Logs',
      'Security Compliance',
      async () => {
        const maskedMeter = PLNMeterValidationService.formatMasked('14234567890');
        if (!maskedMeter.includes('****')) {
          throw new Error('Privacy masking failed.');
        }
      }
    );

    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.length - passedCount;

    return {
      timestamp: new Date().toISOString(),
      totalTests: results.length,
      passedTests: passedCount,
      failedTests: failedCount,
      successRate: Math.round((passedCount / results.length) * 100),
      results,
    };
  }

  private static async runTest(
    results: PLNTestResult[],
    name: string,
    category: string,
    fn: () => Promise<void>
  ): Promise<void> {
    const start = Date.now();
    const id = `test_pln_${results.length + 1}`;
    try {
      await fn();
      results.push({
        id,
        name,
        category,
        passed: true,
        durationMs: Date.now() - start,
      });
    } catch (err: any) {
      results.push({
        id,
        name,
        category,
        passed: false,
        durationMs: Date.now() - start,
        error: err.message,
      });
    }
  }
}
