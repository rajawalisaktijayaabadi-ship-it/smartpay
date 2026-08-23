import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { appConfig } from './src/config/app';
import { APP_CONFIG_CONSTANTS } from './src/constants/app';
import { createSuccessResponse, createErrorResponse } from './src/lib/api-response';
import { userRepository } from './src/repositories/user.repository';
import { walletRepository } from './src/repositories/wallet.repository';
import { transactionRepository } from './src/repositories/transaction.repository';
import { productRepository } from './src/repositories/product.repository';
import { providerRepository } from './src/repositories/provider.repository';
import { ledgerRepository } from './src/repositories/ledger.repository';
import { depositRepository } from './src/repositories/deposit.repository';
import { withdrawalRepository } from './src/repositories/withdrawal.repository';
import { adjustmentRepository } from './src/repositories/adjustment.repository';
import { cashbackRepository } from './src/repositories/cashback.repository';
import { commissionRepository } from './src/repositories/commission.repository';
import { walletLimitRepository, financialAccountRepository } from './src/repositories/wallet-limit.repository';
import { walletService } from './src/services/wallet/wallet.service';
import { depositService } from './src/services/wallet/deposit.service';
import { withdrawalService } from './src/services/wallet/withdrawal.service';
import { adjustmentService } from './src/services/wallet/adjustment.service';
import { cashbackService } from './src/services/wallet/cashback.service';
import { commissionService } from './src/services/wallet/commission.service';
import { walletReconciliationService } from './src/services/wallet/reconciliation.service';
import { aiWalletAssistantService } from './src/services/wallet/ai-wallet-assistant.service';
import { financialTestSuite } from './src/services/wallet/financial-test-suite';
import { financialAccountRepository as doubleEntryAccountRepository } from './src/repositories/financial-account.repository';
import { journalRepository } from './src/repositories/journal.repository';
import { ledgerTransactionRepository } from './src/repositories/ledger-transaction.repository';
import { ledgerEntryRepository as doubleEntryItemRepository } from './src/repositories/ledger-entry.repository';
import { doubleEntryAdjustmentRepository } from './src/repositories/double-entry-adjustment.repository';
import { accountingPeriodRepository } from './src/repositories/accounting-period.repository';
import { TransactionEngineService, transactionEngineService } from './src/services/transaction/transaction-engine.service';
import { TransactionStatus } from './src/types/transaction';
import { transactionWebhookService } from './src/services/transaction/transaction-webhook.service';
import { transactionRefundService } from './src/services/transaction/transaction-refund.service';
import { transactionRecoveryService } from './src/services/transaction/transaction-recovery.service';
import { transactionTestSuiteService } from './src/services/transaction/transaction-test-suite.service';
import { transactionAttemptRepository } from './src/repositories/transaction-attempt.repository';
import { transactionLogRepository } from './src/repositories/transaction-log.repository';
import { ledgerPostingService } from './src/services/ledger/ledger-posting.service';
import { ledgerReversalService } from './src/services/ledger/ledger-reversal.service';
import { ledgerAdjustmentService } from './src/services/ledger/ledger-adjustment.service';
import { ledgerReconciliationService } from './src/services/ledger/ledger-reconciliation.service';
import { ledgerBalanceService } from './src/services/ledger/ledger-balance.service';
import { doubleEntryTestSuiteService } from './src/services/ledger/double-entry-test-suite.service';
import { paymentIntentRepository } from './src/repositories/payment-intent.repository';
import { paymentOrderRepository } from './src/repositories/payment-order.repository';
import { paymentAttemptRepository } from './src/repositories/payment-attempt.repository';
import { paymentProviderRepository } from './src/repositories/payment-provider.repository';
import { paymentWebhookRepository } from './src/repositories/payment-webhook.repository';
import { paymentRefundRepository } from './src/repositories/payment-refund.repository';
import { paymentReconciliationRepository } from './src/repositories/payment-reconciliation.repository';
import { paymentIntentService } from './src/services/payment-gateway/payment-intent.service';
import { paymentWebhookService } from './src/services/payment-gateway/payment-webhook.service';
import { paymentRefundService } from './src/services/payment-gateway/payment-refund.service';
import { paymentExpirationService } from './src/services/payment-gateway/payment-expiration.service';
import { paymentReconciliationService } from './src/services/payment-gateway/payment-reconciliation.service';
import { PaymentGatewayTestSuiteService } from './src/services/payment-gateway/payment-gateway-test-suite.service';
import { paymentMethodRepository } from './src/repositories/payment-method.repository';
import { paymentMethodProviderRepository } from './src/repositories/payment-method-provider.repository';
import { paymentLinkRepository } from './src/repositories/payment-link.repository';
import { paymentMethodEngine } from './src/services/payment-method/payment-method.engine';
import { paymentMethodTestSuiteService } from './src/services/payment-method/payment-method-test-suite.service';
import { PaymentMethodCode, PaymentMethodStatus, PaymentEnvironment } from './src/types/payment-method';
import { aiService } from './src/services/ai/ai.service';
import { authService } from './src/services/auth/auth.service';
import { deviceSessionService } from './src/services/auth/device-session.service';
import { getSecurityAuditLogs } from './src/auth/utils/audit';
import { logger } from './src/utils/logger/logger';

async function startServer() {
  const app = express();
  const PORT = appConfig.port || 3000;

  app.use(express.json());

  // ==========================================
  // API ROUTES
  // ==========================================

  // 1. Health Check Endpoint
  app.get('/api/health', async (req, res) => {
    try {
      res.json(
        createSuccessResponse({
          status: 'UP',
          appName: APP_CONFIG_CONSTANTS.NAME,
          version: APP_CONFIG_CONSTANTS.VERSION,
          environment: appConfig.env,
          timestamp: new Date().toISOString(),
          uptimeSeconds: Math.floor(process.uptime()),
          checks: {
            database: 'READY',
            authService: 'OPERATIONAL',
            providers: 'HEALTHY',
            ledgerEngine: 'IMMUTABLE_OK',
          },
        })
      );
    } catch (err: any) {
      logger.error('Health check failed', err);
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // ==========================================
  // AUTHENTICATION & SECURITY ENDPOINTS
  // ==========================================

  // 2. Auth: Register
  app.post('/api/auth/register', async (req, res) => {
    try {
      const result = await authService.register(req.body);
      if (!result.success) {
        return res.status(400).json(createErrorResponse(result.error?.code || 'AUTH_ERROR', result.error?.message || 'Registrasi gagal'));
      }
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 3. Auth: Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const result = await authService.login(req.body);
      if (!result.success) {
        return res.status(result.error?.status || 401).json(createErrorResponse(result.error?.code || 'AUTH_FAILED', result.error?.message || 'Login gagal'));
      }
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4. Auth: Logout
  app.post('/api/auth/logout', async (req, res) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      const result = await authService.logout(token);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 5. Auth: Send OTP
  app.post('/api/auth/otp/send', async (req, res) => {
    try {
      const { identifier, type, channel } = req.body;
      if (!identifier) {
        return res.status(400).json(createErrorResponse('VALIDATION_ERROR', 'Identifier is required'));
      }
      const challenge = await authService.sendOtp({ identifier, type, channel });
      res.json(createSuccessResponse(challenge));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 6. Auth: Verify OTP
  app.post('/api/auth/otp/verify', async (req, res) => {
    try {
      const { code, challengeId, identifier } = req.body;
      const result = await authService.verifyOtp({ code, challengeId, identifier });
      if (!result.success) {
        return res.status(400).json(createErrorResponse('OTP_INVALID', result.error || 'Kode OTP salah'));
      }
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 7. Auth: Forgot Password Request
  app.post('/api/auth/password/forgot', async (req, res) => {
    try {
      const { email } = req.body;
      const result = await authService.requestPasswordReset(email);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 8. Auth: Reset Password
  app.post('/api/auth/password/reset', async (req, res) => {
    try {
      const result = await authService.resetPassword(req.body);
      if (!result.success) {
        return res.status(400).json(createErrorResponse('PASSWORD_RESET_FAILED', result.error || 'Gagal reset password'));
      }
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 9. Auth: Device Sessions
  app.get('/api/auth/devices', async (req, res) => {
    try {
      const userId = (req.query.userId as string) || 'usr_cust_01';
      const devices = await deviceSessionService.getUserDevices(userId);
      res.json(createSuccessResponse(devices));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 10. Auth: Revoke Device Session
  app.post('/api/auth/devices/revoke', async (req, res) => {
    try {
      const { sessionId, userId } = req.body;
      const success = await deviceSessionService.revokeDevice(sessionId, userId || 'usr_cust_01');
      res.json(createSuccessResponse({ success }));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 11. Auth: Security Audit Logs
  app.get('/api/auth/audit-logs', async (req, res) => {
    try {
      const userId = req.query.userId as string;
      const logs = getSecurityAuditLogs(userId);
      res.json(createSuccessResponse(logs));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 2. Users API
  app.get('/api/users', async (req, res) => {
    try {
      const users = await userRepository.findMany();
      res.json(createSuccessResponse(users.data, users.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 3. Products Catalog API
  app.get('/api/ppob/products', async (req, res) => {
    try {
      const products = await productRepository.findMany();
      res.json(createSuccessResponse(products.data, products.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // ==========================================
  // TRANSACTION ENGINE ENDPOINTS (PROMPT 10)
  // ==========================================

  // 4.1. List Transactions with Rich Filters & Pagination
  app.get('/api/transactions', async (req, res) => {
    try {
      const { data, meta } = await transactionEngineService.queryTransactions({
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        status: req.query.status as any,
        serviceType: req.query.serviceType as any,
        transactionType: req.query.transactionType as any,
        providerId: req.query.providerId as string,
        userId: req.query.userId as string,
        search: req.query.search as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        minAmount: req.query.minAmount ? Number(req.query.minAmount) : undefined,
        maxAmount: req.query.maxAmount ? Number(req.query.maxAmount) : undefined,
      });
      res.json(createSuccessResponse(data, meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4.2. Executive Transaction Engine Metrics
  app.get('/api/transactions/metrics/stats', async (req, res) => {
    try {
      const metrics = await transactionEngineService.getMetrics();
      res.json(createSuccessResponse(metrics));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4.3. Run Transaction Engine Automated Test Suite
  app.post('/api/transactions/test-suite/run', async (req, res) => {
    try {
      const report = await transactionTestSuiteService.runAllTests();
      res.json(createSuccessResponse(report));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4.4. Trigger Background Recovery Worker Sweep
  app.post('/api/transactions/recovery/sweep', async (req, res) => {
    try {
      const thresholdMs = req.body.thresholdMs ? Number(req.body.thresholdMs) : 60000;
      const summary = await transactionRecoveryService.runRecoverySweep(thresholdMs);
      res.json(createSuccessResponse(summary));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4.5. Get Transaction Details (with timeline, logs, attempts, receipt)
  app.get('/api/transactions/:id', async (req, res) => {
    try {
      const details = await transactionEngineService.getTransactionDetails(req.params.id);
      res.json(createSuccessResponse(details));
    } catch (err: any) {
      res.status(err.statusCode || 404).json(createErrorResponse(err.code || 'NOT_FOUND', err.message));
    }
  });

  // 4.6. Get Transaction Logs Audit Trail
  app.get('/api/transactions/:id/logs', async (req, res) => {
    try {
      const logs = await transactionLogRepository.findByTransactionId(req.params.id);
      res.json(createSuccessResponse(logs));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4.7. Get Transaction Provider Attempts
  app.get('/api/transactions/:id/attempts', async (req, res) => {
    try {
      const attempts = await transactionAttemptRepository.findByTransactionId(req.params.id);
      res.json(createSuccessResponse(attempts));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4.8. Get Customer Printable / Shareable Receipt
  app.get('/api/transactions/:id/receipt', async (req, res) => {
    try {
      const details = await transactionEngineService.getTransactionDetails(req.params.id);
      res.json(createSuccessResponse(details.receipt));
    } catch (err: any) {
      res.status(err.statusCode || 404).json(createErrorResponse(err.code || 'NOT_FOUND', err.message));
    }
  });

  // 4.9. Create Transaction (Orchestrated with Idempotency)
  app.post('/api/transactions', async (req, res) => {
    try {
      const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body.idempotencyKey;
      const created = await transactionEngineService.createTransaction({
        ...req.body,
        idempotencyKey,
      });

      // Auto-process if requested or standard flow
      if (req.body.autoProcess !== false) {
        const processed = await transactionEngineService.processTransaction(created.transactionId);
        return res.status(201).json(createSuccessResponse(processed));
      }

      res.status(201).json(createSuccessResponse(created));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'TRANSACTION_CREATE_FAILED', err.message));
    }
  });

  // 4.10. Process / Execute Transaction Pipeline
  app.post('/api/transactions/:id/process', async (req, res) => {
    try {
      const result = await transactionEngineService.processTransaction(req.params.id);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'PROCESSING_FAILED', err.message));
    }
  });

  // 4.11. Retry Failed / Pending Transaction
  app.post('/api/transactions/:id/retry', async (req, res) => {
    try {
      const result = await transactionEngineService.retryTransaction(req.params.id);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'RETRY_FAILED', err.message));
    }
  });

  // 4.12. Inquire Status from Upstream Provider
  app.post('/api/transactions/:id/inquiry', async (req, res) => {
    try {
      const result = await transactionEngineService.inquireStatus(req.params.id);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'INQUIRY_FAILED', err.message));
    }
  });

  // 4.13. Cancel Transaction
  app.post('/api/transactions/:id/cancel', async (req, res) => {
    try {
      const reason = req.body.reason || 'Dibatalkan oleh operator';
      const actorId = req.body.actorId || 'ADMIN';
      const result = await transactionEngineService.cancelTransaction(req.params.id, reason, actorId);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'CANCEL_FAILED', err.message));
    }
  });

  // 4.14. Refund Transaction (Partial or Full with Double-Entry Ledger Posting)
  app.post('/api/transactions/:id/refund', async (req, res) => {
    try {
      const { amount, reason, requestedBy, idempotencyKey } = req.body;
      const result = await transactionRefundService.processRefund({
        transactionId: req.params.id,
        amount: Number(amount),
        reason: reason || 'Permintaan refund dari customer service',
        requestedBy: requestedBy || 'ADMIN',
        idempotencyKey,
      });
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'REFUND_FAILED', err.message));
    }
  });

  // 4.15. Inbound Provider Webhook Ingestion
  app.post('/api/webhooks/providers/:provider', async (req, res) => {
    try {
      const provider = req.params.provider.toUpperCase();
      const signature = (req.headers['x-callback-signature'] || req.headers['x-signature'] || req.headers['authorization']) as string;
      const eventId = (req.headers['x-event-id'] as string) || req.body.event_id || req.body.id || `evt_${Date.now()}`;
      const transactionReference = req.body.reference || req.body.merchant_ref || req.body.order_id || req.body.trx_id;
      const rawStatus = (req.body.status || 'PAID').toString().toUpperCase();

      let targetStatus = TransactionStatus.SUCCESS;
      if (rawStatus === 'FAILED' || rawStatus === 'EXPIRED' || rawStatus === 'CANCELLED') {
        targetStatus = rawStatus as any;
      }

      const result = await transactionWebhookService.processWebhook({
        providerId: provider,
        eventId,
        signature,
        payload: req.body,
        transactionReference,
        status: targetStatus,
        providerReference: req.body.provider_reference || req.body.sn || req.body.tripay_reference,
        errorMessage: req.body.error_message || req.body.message,
      });

      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse(err.code || 'WEBHOOK_FAILED', err.message));
    }
  });

  // 5. Providers H2H Status API
  app.get('/api/providers', async (req, res) => {
    try {
      const providers = await providerRepository.findMany();
      res.json(createSuccessResponse(providers.data, providers.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 6. Smart AI Consultation Endpoint
  app.post('/api/ai/consult', async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json(createErrorResponse('VALIDATION_ERROR', 'Prompt is required'));
      }
      const answer = await aiService.consult({ prompt });
      res.json(createSuccessResponse(answer));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // ==========================================
  // WALLET & LEDGER ENGINE ENDPOINTS (PROMPT 08)
  // ==========================================

  // Get Wallet & Balances
  app.get('/api/wallet', async (req, res) => {
    try {
      const userId = (req.query.userId as string) || 'usr_cust_01';
      const wallet = await walletService.getWallet(userId);
      res.json(createSuccessResponse(wallet));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Get All Wallets (Admin / Finance)
  app.get('/api/wallets', async (req, res) => {
    try {
      const wallets = await walletRepository.getAllWallets();
      res.json(createSuccessResponse(wallets));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Get Immutable Ledger Entries
  app.get('/api/ledger', async (req, res) => {
    try {
      const walletId = req.query.walletId as string;
      const direction = req.query.direction as 'CREDIT' | 'DEBIT';
      const referenceType = req.query.referenceType as string;

      if (walletId) {
        const result = await ledgerRepository.findByWalletId(walletId, { direction, referenceType });
        res.json(createSuccessResponse(result.data, result.meta));
      } else {
        const result = await ledgerRepository.findMany();
        res.json(createSuccessResponse(result.data, result.meta));
      }
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Atomic Wallet Credit
  app.post('/api/wallet/credit', async (req, res) => {
    try {
      const { userId, amount, referenceType, referenceId, description, idempotencyKey } = req.body;
      const result = await walletService.credit(
        userId || 'usr_cust_01',
        Number(amount),
        referenceType,
        referenceId,
        description,
        { idempotencyKey }
      );
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Atomic Wallet Debit
  app.post('/api/wallet/debit', async (req, res) => {
    try {
      const { userId, amount, referenceType, referenceId, description, idempotencyKey } = req.body;
      const result = await walletService.debit(
        userId || 'usr_cust_01',
        Number(amount),
        referenceType,
        referenceId,
        description,
        { idempotencyKey }
      );
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Deposit: Initiate
  app.post('/api/wallet/deposit/initiate', async (req, res) => {
    try {
      const deposit = await depositService.initiateDeposit(req.body);
      res.json(createSuccessResponse(deposit));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Deposit: Webhook / Callback Simulation
  app.post('/api/wallet/deposit/callback', async (req, res) => {
    try {
      const updated = await depositService.processDepositCallback(req.body);
      res.json(createSuccessResponse(updated));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Deposits: List
  app.get('/api/wallet/deposits', async (req, res) => {
    try {
      const userId = (req.query.userId as string) || 'usr_cust_01';
      const deposits = await depositRepository.findByUserId(userId);
      res.json(createSuccessResponse(deposits.data, deposits.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Withdrawal: Request
  app.post('/api/wallet/withdrawal/request', async (req, res) => {
    try {
      const withdrawal = await withdrawalService.requestWithdrawal(req.body);
      res.json(createSuccessResponse(withdrawal));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Withdrawal: Complete / Approve (Admin/Finance)
  app.post('/api/wallet/withdrawal/complete', async (req, res) => {
    try {
      const { withdrawalId, notes } = req.body;
      const result = await withdrawalService.completeWithdrawal(withdrawalId, notes);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Withdrawal: Reject (Admin/Finance)
  app.post('/api/wallet/withdrawal/reject', async (req, res) => {
    try {
      const { withdrawalId, reason, adminUserId, adminName } = req.body;
      const result = await withdrawalService.rejectWithdrawal(withdrawalId, reason, adminUserId, adminName);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Withdrawals: List
  app.get('/api/wallet/withdrawals', async (req, res) => {
    try {
      const userId = (req.query.userId as string) || 'usr_cust_01';
      const withdrawals = await withdrawalRepository.findByUserId(userId);
      res.json(createSuccessResponse(withdrawals.data, withdrawals.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Adjustments: List
  app.get('/api/wallet/adjustments', async (req, res) => {
    try {
      const list = await adjustmentRepository.findMany();
      res.json(createSuccessResponse(list.data, list.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Adjustments: Maker Request
  app.post('/api/wallet/adjustments/request', async (req, res) => {
    try {
      const adj = await adjustmentService.requestAdjustment(req.body);
      res.json(createSuccessResponse(adj));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Adjustments: Checker Approve
  app.post('/api/wallet/adjustments/approve', async (req, res) => {
    try {
      const { adjustmentId, checkerUserId, checkerName, notes } = req.body;
      const adj = await adjustmentService.approveAndPost(adjustmentId, checkerUserId, checkerName, notes);
      res.json(createSuccessResponse(adj));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Adjustments: Checker Reject
  app.post('/api/wallet/adjustments/reject', async (req, res) => {
    try {
      const { adjustmentId, checkerUserId, checkerName, reason } = req.body;
      const adj = await adjustmentService.rejectAdjustment(adjustmentId, checkerUserId, checkerName, reason);
      res.json(createSuccessResponse(adj));
    } catch (err: any) {
      res.status(err.status || 500).json(createErrorResponse(err.code || 'INTERNAL_ERROR', err.message));
    }
  });

  // Cashback Rules
  app.get('/api/wallet/cashback/rules', async (req, res) => {
    try {
      const rules = await cashbackRepository.getRules();
      res.json(createSuccessResponse(rules));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Commission Rules & Tiers
  app.get('/api/wallet/commission/rules', async (req, res) => {
    try {
      const rules = await commissionRepository.getRules();
      res.json(createSuccessResponse(rules));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Financial Limits
  app.get('/api/wallet/limits', async (req, res) => {
    try {
      const limits = await walletLimitRepository.getAllLimits();
      res.json(createSuccessResponse(limits));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Double-Entry Chart of Accounts
  app.get('/api/wallet/accounts', async (req, res) => {
    try {
      const accounts = await financialAccountRepository.getAccounts();
      res.json(createSuccessResponse(accounts));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Financial Reconciliation Audit
  app.get('/api/wallet/reconciliation', async (req, res) => {
    try {
      const report = await walletReconciliationService.reconcileAllWallets();
      res.json(createSuccessResponse(report));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // Live Financial Test Suite Runner
  app.post('/api/wallet/test-suite/run', async (req, res) => {
    try {
      const results = await financialTestSuite.runAllTests();
      res.json(createSuccessResponse(results));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // AI Financial Assistant Query
  app.post('/api/wallet/ai-assistant', async (req, res) => {
    try {
      const { query, userId } = req.body;
      const wallet = await walletService.getWallet(userId || 'usr_cust_01');
      const entries = await ledgerRepository.getEntriesForWallet(wallet.id);
      const answer = await aiWalletAssistantService.answerQuery(query || '', wallet, entries);
      const insights = aiWalletAssistantService.generateInsights(wallet, entries);
      res.json(createSuccessResponse({ answer, insights }));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // ==========================================
  // DOUBLE-ENTRY LEDGER & ACCOUNTING CORE APIS
  // ==========================================

  // 1. Get Financial Accounts (Chart of Accounts)
  app.get('/api/ledger/accounts', async (req, res) => {
    try {
      const { accountType, status, ownerType, search } = req.query;
      const accounts = await doubleEntryAccountRepository.findAll({
        accountType: accountType as any,
        status: status as any,
        ownerType: ownerType as any,
        search: search as string,
        limit: 100,
      });
      res.json(createSuccessResponse(accounts.data, accounts.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 2. Get Financial Account by ID or Code with balance calculation
  app.get('/api/ledger/accounts/:id', async (req, res) => {
    try {
      let acc = await doubleEntryAccountRepository.findById(req.params.id);
      if (!acc) {
        acc = await doubleEntryAccountRepository.findByCode(req.params.id);
      }
      if (!acc) {
        return res.status(404).json(createErrorResponse('ACCOUNT_NOT_FOUND', 'Financial account not found'));
      }
      const balanceDetails = await ledgerBalanceService.calculateBalance(acc.id);
      res.json(createSuccessResponse({ account: acc, balanceDetails }));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 3. Get Journals
  app.get('/api/ledger/journals', async (req, res) => {
    try {
      const { journalType, status, referenceType, referenceId, dateFrom, dateTo, search, page, limit } = req.query;
      const journals = await journalRepository.findAll({
        journalType: journalType as any,
        status: status as any,
        referenceType: referenceType as string,
        referenceId: referenceId as string,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        search: search as string,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
      });

      // Attach entries for full transparency
      const enriched = await Promise.all(
        journals.data.map(async (j) => {
          const entries = await doubleEntryItemRepository.findByJournalId(j.id);
          return { ...j, entries };
        })
      );

      res.json(createSuccessResponse(enriched, journals.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4. Get Journal Detail by ID
  app.get('/api/ledger/journals/:id', async (req, res) => {
    try {
      const journal = await journalRepository.findById(req.params.id);
      if (!journal) {
        return res.status(404).json(createErrorResponse('JOURNAL_NOT_FOUND', 'Journal not found'));
      }
      const entries = await doubleEntryItemRepository.findByJournalId(journal.id);
      res.json(createSuccessResponse({ ...journal, entries }));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 5. Get Ledger Transactions
  app.get('/api/ledger/transactions', async (req, res) => {
    try {
      const { transactionType, referenceType, referenceId } = req.query;
      const txs = await ledgerTransactionRepository.findAll({
        transactionType: transactionType as any,
        referenceType: referenceType as string,
        referenceId: referenceId as string,
      });
      res.json(createSuccessResponse(txs.data, txs.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 6. Get Ledger Entries (Immutable Line Items)
  app.get('/api/ledger/entries', async (req, res) => {
    try {
      const { financialAccountId, accountCode, entryType, journalId, dateFrom, dateTo, page, limit } = req.query;
      const entries = await doubleEntryItemRepository.findAll({
        financialAccountId: financialAccountId as string,
        accountCode: accountCode as string,
        entryType: entryType as any,
        journalId: journalId as string,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
      });
      res.json(createSuccessResponse(entries.data, entries.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 7. Post Double-Entry Journal (Atomic & Balanced)
  app.post('/api/ledger/journals/post', async (req, res) => {
    try {
      const journal = await ledgerPostingService.postJournal(req.body);
      res.json(createSuccessResponse(journal));
    } catch (err: any) {
      const code = err.statusCode === 400 ? 'JOURNAL_POSTING_FAILED' : 'INTERNAL_ERROR';
      res.status(err.statusCode || 400).json(createErrorResponse(code, err.message));
    }
  });

  // 8. Reverse Journal (Full or Partial)
  app.post('/api/ledger/reversals', async (req, res) => {
    try {
      const result = await ledgerReversalService.reverseJournal(req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse('REVERSAL_FAILED', err.message));
    }
  });

  // 9. Adjustment Maker-Checker Endpoints
  app.get('/api/ledger/adjustments', async (req, res) => {
    try {
      const { status } = req.query;
      const list = await doubleEntryAdjustmentRepository.findAll({ status: status as any });
      res.json(createSuccessResponse(list.data, list.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  app.post('/api/ledger/adjustments/request', async (req, res) => {
    try {
      const result = await ledgerAdjustmentService.requestAdjustment(req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse('ADJUSTMENT_REQUEST_FAILED', err.message));
    }
  });

  app.post('/api/ledger/adjustments/approve', async (req, res) => {
    try {
      const result = await ledgerAdjustmentService.approveAdjustment(req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse('ADJUSTMENT_APPROVAL_FAILED', err.message));
    }
  });

  app.post('/api/ledger/adjustments/reject', async (req, res) => {
    try {
      const result = await ledgerAdjustmentService.rejectAdjustment(req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(createErrorResponse('ADJUSTMENT_REJECTION_FAILED', err.message));
    }
  });

  // 10. Accounting Periods
  app.get('/api/ledger/periods', async (req, res) => {
    try {
      const periods = await accountingPeriodRepository.findAll();
      res.json(createSuccessResponse(periods.data));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 11. Accounting Trial Balance & Reconciliation
  app.get('/api/ledger/reconciliation', async (req, res) => {
    try {
      const report = await ledgerReconciliationService.runReconciliation();
      res.json(createSuccessResponse(report));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 12. Double-Entry Test Suite Runner (15 Scenarios)
  app.post('/api/ledger/test-suite/run', async (req, res) => {
    try {
      const report = await doubleEntryTestSuiteService.runAllTests();
      res.json(createSuccessResponse(report));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 13. Ledger Export (CSV Format)
  app.get('/api/ledger/export', async (req, res) => {
    try {
      const { data: entries } = await doubleEntryItemRepository.findAll({ limit: 1000 });
      const csvHeader = 'ID,JournalID,AccountCode,AccountName,AccountType,EntryType,Amount,Currency,BalanceBefore,BalanceAfter,Description,CreatedAt\n';
      const csvRows = entries.map(e =>
        `"${e.id}","${e.journalId || ''}","${e.accountCode || ''}","${e.accountName || ''}","${e.accountType || ''}","${e.entryType}",${e.amount},"${e.currency}",${e.balanceBefore || 0},${e.balanceAfter || 0},"${(e.description || '').replace(/"/g, '""')}","${e.createdAt}"`
      ).join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="smartpay_ledger_export.csv"');
      res.send(csvHeader + csvRows);
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // ==========================================
  // PAYMENT GATEWAY & MULTI-PROVIDER ENDPOINTS
  // ==========================================

  // 1. Create Payment Intent
  app.post('/api/payment-gateway/intents', async (req, res) => {
    try {
      const idempotencyKey = (req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string | undefined;
      const result = await paymentIntentService.createIntent(req.body, idempotencyKey);
      res.status(201).json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 400).json(createErrorResponse(err.code || 'PAYMENT_INTENT_ERROR', err.message));
    }
  });

  // 2. List Payment Intents
  app.get('/api/payment-gateway/intents', async (req, res) => {
    try {
      const params = {
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        status: req.query.status as any,
        paymentMethod: req.query.paymentMethod as any,
        providerId: req.query.providerId as string,
        search: req.query.search as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
      };
      const result = await paymentIntentRepository.findAll(params);
      res.json(createSuccessResponse(result.data, result.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 3. Get Payment Intent Details
  app.get('/api/payment-gateway/intents/:id', async (req, res) => {
    try {
      const details = await paymentIntentService.getIntentDetails(req.params.id);
      if (!details) {
        return res.status(404).json(createErrorResponse('PAYMENT_NOT_FOUND', `Payment Intent ${req.params.id} not found`));
      }
      res.json(createSuccessResponse(details));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 4. Confirm / Simulate Payment
  app.post('/api/payment-gateway/intents/:id/confirm', async (req, res) => {
    try {
      const result = await paymentIntentService.confirmPayment(req.params.id, req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 400).json(createErrorResponse(err.code || 'PAYMENT_CONFIRMATION_ERROR', err.message));
    }
  });

  // 5. Cancel Payment Intent
  app.post('/api/payment-gateway/intents/:id/cancel', async (req, res) => {
    try {
      const result = await paymentIntentService.cancelIntent(req.params.id, req.body.reason);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 400).json(createErrorResponse(err.code || 'PAYMENT_CANCEL_ERROR', err.message));
    }
  });

  // 6. Refresh / Sync Payment from Provider
  app.post('/api/payment-gateway/intents/:id/refresh', async (req, res) => {
    try {
      const result = await paymentIntentService.refreshPayment(req.params.id);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 400).json(createErrorResponse(err.code || 'PAYMENT_REFRESH_ERROR', err.message));
    }
  });

  // 7. Inbound Webhook Ingestion
  app.post('/api/payment-gateway/webhooks/:providerId', async (req, res) => {
    try {
      const signature = (req.headers['x-callback-signature'] ||
        req.headers['x-signature'] ||
        req.headers['signature']) as string | undefined;

      const result = await paymentWebhookService.processPaymentWebhook({
        providerId: req.params.providerId,
        eventId: req.headers['x-event-id'] as string | undefined,
        signature,
        payload: req.body,
      });

      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 400).json(createErrorResponse(err.code || 'WEBHOOK_PROCESSING_ERROR', err.message));
    }
  });

  // 8. List Webhook Logs
  app.get('/api/payment-gateway/webhooks', async (req, res) => {
    try {
      const result = await paymentWebhookRepository.findAll({
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      });
      res.json(createSuccessResponse(result.data, result.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 9. Process Refund (Full or Partial)
  app.post('/api/payment-gateway/refunds', async (req, res) => {
    try {
      const idempotencyKey = (req.headers['idempotency-key'] || req.headers['x-idempotency-key']) as string | undefined;
      const result = await paymentRefundService.processRefund({
        ...req.body,
        idempotencyKey,
      });
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(err.status || 400).json(createErrorResponse(err.code || 'REFUND_ERROR', err.message));
    }
  });

  // 10. List Refunds
  app.get('/api/payment-gateway/refunds', async (req, res) => {
    try {
      const result = await paymentRefundRepository.findAll({
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
      });
      res.json(createSuccessResponse(result.data, result.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 11. List Providers & Health Telemetry
  app.get('/api/payment-gateway/providers', async (req, res) => {
    try {
      const result = await paymentProviderRepository.findAll();
      res.json(createSuccessResponse(result.data));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 12. Run Expiration Sweeper
  app.post('/api/payment-gateway/expiration/sweep', async (req, res) => {
    try {
      const result = await paymentExpirationService.sweepExpiredIntents();
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 13. Run Statement Batch Reconciliation
  app.post('/api/payment-gateway/reconciliation/run', async (req, res) => {
    try {
      const result = await paymentReconciliationService.runReconciliationBatch(req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 14. List Reconciliation Batches
  app.get('/api/payment-gateway/reconciliation/batches', async (req, res) => {
    try {
      const result = await paymentReconciliationRepository.findAllBatches();
      res.json(createSuccessResponse(result.data, result.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 15. List Reconciliation Discrepancies & Records
  app.get('/api/payment-gateway/reconciliation/records', async (req, res) => {
    try {
      const params = {
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 30,
        matchStatus: req.query.matchStatus as string,
        resolved: req.query.resolved ? req.query.resolved === 'true' : undefined,
        providerId: req.query.providerId as string,
      };
      const result = await paymentReconciliationRepository.findAll(params);
      res.json(createSuccessResponse(result.data, result.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 16. Resolve Reconciliation Discrepancy
  app.post('/api/payment-gateway/reconciliation/resolve', async (req, res) => {
    try {
      const result = await paymentReconciliationService.resolveDiscrepancy(req.body);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('RECONCILIATION_RESOLVE_ERROR', err.message));
    }
  });

  // 17. Payment Gateway Metrics
  app.get('/api/payment-gateway/metrics', async (req, res) => {
    try {
      const metrics = await paymentIntentRepository.getMetrics();
      res.json(createSuccessResponse(metrics));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 18. Run Payment Gateway 18-Scenario Automated Test Suite
  app.post('/api/payment-gateway/test-suite/run', async (req, res) => {
    try {
      const report = await PaymentGatewayTestSuiteService.runAllTests();
      res.json(createSuccessResponse(report));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // ==========================================
  // PAYMENT METHOD ENGINE (PROMPT 12)
  // ==========================================

  // 19. Get Available Payment Methods (Filtered by limits, status, currency)
  app.get('/api/payment-methods', async (req, res) => {
    try {
      const amount = req.query.amount ? parseFloat(req.query.amount as string) : undefined;
      const currency = (req.query.currency as string) || 'IDR';
      const category = req.query.category as any;
      const merchantId = req.query.merchantId as string;

      const methods = await paymentMethodEngine.getAvailableMethods({
        amount,
        currency,
        category,
        merchantId,
        customerVisibleOnly: true,
      });

      res.json(createSuccessResponse(methods));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('PAYMENT_METHOD_QUERY_ERROR', err.message));
    }
  });

  // 20. Get Payment Method Detail by Code
  app.get('/api/payment-methods/:code', async (req, res) => {
    try {
      const code = req.params.code.toUpperCase() as PaymentMethodCode;
      const method = await paymentMethodRepository.findByCode(code);
      if (!method) {
        return res.status(404).json(createErrorResponse('NOT_FOUND', `Payment method ${code} not found`));
      }
      res.json(createSuccessResponse(method));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 21. Validate Payment Method Context
  app.post('/api/payment-methods/validate', async (req, res) => {
    try {
      const validation = await paymentMethodEngine.validatePayment(req.body);
      res.json(createSuccessResponse(validation));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('VALIDATION_ERROR', err.message));
    }
  });

  // 22. Process/Create Payment via Method Adapter
  app.post('/api/payment-methods/:code/create', async (req, res) => {
    try {
      const code = req.params.code.toUpperCase() as PaymentMethodCode;
      const context = {
        ...req.body,
        paymentMethodCode: code,
        environment: req.body.environment || PaymentEnvironment.SANDBOX,
      };
      const result = await paymentMethodEngine.processPayment(context);
      res.json(createSuccessResponse(result));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('PAYMENT_EXECUTION_ERROR', err.message));
    }
  });

  // 23. Get Payment Status via Adapter
  app.get('/api/payment-methods/:code/status', async (req, res) => {
    try {
      const code = req.params.code.toUpperCase() as PaymentMethodCode;
      const context = {
        intentId: req.query.intentId as string,
        providerReference: req.query.providerReference as string,
        paymentMethodCode: code,
      };
      const statusResult = await paymentMethodEngine.getPaymentStatus(context);
      res.json(createSuccessResponse(statusResult));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('STATUS_INQUIRY_ERROR', err.message));
    }
  });

  // 24. Public Payment Link Lookup
  app.get('/api/pay/link/:token', async (req, res) => {
    try {
      const token = req.params.token;
      const link = await paymentLinkRepository.findByToken(token);
      if (!link) {
        return res.status(404).json(createErrorResponse('NOT_FOUND', 'Payment link not found or expired'));
      }
      res.json(createSuccessResponse(link));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 25. Public Payment Link Checkout Execution
  app.post('/api/pay/link/:token/process', async (req, res) => {
    try {
      const token = req.params.token;
      const link = await paymentLinkRepository.findByToken(token);
      if (!link) {
        return res.status(404).json(createErrorResponse('NOT_FOUND', 'Payment link invalid or expired'));
      }

      if (link.status === 'PAID') {
        return res.status(400).json(createErrorResponse('ALREADY_PAID', 'This payment link has already been settled.'));
      }

      if (link.status === 'EXPIRED' || new Date(link.expiresAt) < new Date()) {
        return res.status(400).json(createErrorResponse('LINK_EXPIRED', 'Payment link has expired.'));
      }

      const methodCode = req.body.paymentMethodCode as PaymentMethodCode;
      const channel = req.body.channel;

      const context = {
        intentId: `pi_link_${Date.now()}`,
        orderId: link.shortCode,
        attemptId: `att_link_${Date.now()}`,
        paymentMethodCode: methodCode,
        amount: link.amount,
        currency: link.currency,
        userId: 'PUBLIC_GUEST_USER',
        userName: req.body.customerName || link.customerName || 'Tamu Pembeli',
        userEmail: req.body.customerEmail || link.customerEmail,
        userPhone: req.body.customerPhone || link.customerPhone,
        channel,
        merchantId: link.merchantId,
        metadata: {
          paymentLinkId: link.id,
          token: link.token,
          title: link.title,
        },
        environment: PaymentEnvironment.SANDBOX,
      };

      const result = await paymentMethodEngine.processPayment(context);
      res.json(createSuccessResponse({ link, paymentResult: result }));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('CHECKOUT_ERROR', err.message));
    }
  });

  // ==========================================
  // PAYMENT METHOD CMS & ADMIN APIS
  // ==========================================

  // 26. List All Payment Methods for Admin
  app.get('/api/admin/payment-methods', async (req, res) => {
    try {
      const result = await paymentMethodRepository.findAll();
      res.json(createSuccessResponse(result.data, result.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 27. Create New Payment Method
  app.post('/api/admin/payment-methods', async (req, res) => {
    try {
      const created = await paymentMethodRepository.create(req.body);
      res.status(201).json(createSuccessResponse(created));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('CREATE_ERROR', err.message));
    }
  });

  // 28. Update Payment Method
  app.patch('/api/admin/payment-methods/:id', async (req, res) => {
    try {
      const updated = await paymentMethodRepository.update(req.params.id, req.body);
      res.json(createSuccessResponse(updated));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('UPDATE_ERROR', err.message));
    }
  });

  // 29. Enable/Disable/Maintenance Payment Method
  app.post('/api/admin/payment-methods/:id/enable', async (req, res) => {
    try {
      const updated = await paymentMethodRepository.updateStatus(req.params.id, PaymentMethodStatus.ACTIVE);
      res.json(createSuccessResponse(updated));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('STATUS_ERROR', err.message));
    }
  });

  app.post('/api/admin/payment-methods/:id/disable', async (req, res) => {
    try {
      const updated = await paymentMethodRepository.updateStatus(req.params.id, PaymentMethodStatus.INACTIVE);
      res.json(createSuccessResponse(updated));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('STATUS_ERROR', err.message));
    }
  });

  app.post('/api/admin/payment-methods/:id/maintenance', async (req, res) => {
    try {
      const updated = await paymentMethodRepository.updateStatus(req.params.id, PaymentMethodStatus.MAINTENANCE);
      res.json(createSuccessResponse(updated));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('STATUS_ERROR', err.message));
    }
  });

  // 30. Get Provider Mappings for a Payment Method
  app.get('/api/admin/payment-methods/:id/providers', async (req, res) => {
    try {
      const mappings = await paymentMethodProviderRepository.findByPaymentMethodId(req.params.id);
      res.json(createSuccessResponse(mappings));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
    }
  });

  // 31. Add Provider Mapping to Payment Method
  app.post('/api/admin/payment-methods/:id/providers', async (req, res) => {
    try {
      const mapping = await paymentMethodProviderRepository.create({
        paymentMethodId: req.params.id,
        ...req.body,
      });
      res.status(201).json(createSuccessResponse(mapping));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('MAPPING_ERROR', err.message));
    }
  });

  // 32. Update Provider Mapping
  app.patch('/api/admin/payment-methods/:id/providers/:mappingId', async (req, res) => {
    try {
      const updated = await paymentMethodProviderRepository.update(req.params.mappingId, req.body);
      res.json(createSuccessResponse(updated));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('UPDATE_MAPPING_ERROR', err.message));
    }
  });

  // 33. Remove Provider Mapping
  app.delete('/api/admin/payment-methods/:id/providers/:mappingId', async (req, res) => {
    try {
      const deleted = await paymentMethodProviderRepository.delete(req.params.mappingId);
      res.json(createSuccessResponse({ deleted }));
    } catch (err: any) {
      res.status(400).json(createErrorResponse('DELETE_MAPPING_ERROR', err.message));
    }
  });

  // 34. Run Payment Method 16-Scenario Automated Test Suite
  app.post('/api/admin/payment-methods/test-suite/run', async (req, res) => {
    try {
      const report = await paymentMethodTestSuiteService.runAll();
      res.json(createSuccessResponse(report));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('TEST_SUITE_ERROR', err.message));
    }
  });

  // ==========================================
  // VITE / STATIC SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`SmartPay Full-Stack Server running on port ${PORT}`, {
      env: appConfig.env,
      port: PORT,
    });
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup failure:', err);
  process.exit(1);
});
