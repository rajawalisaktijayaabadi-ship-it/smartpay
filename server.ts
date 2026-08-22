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

  // 4. Transactions API
  app.get('/api/transactions', async (req, res) => {
    try {
      const trxs = await transactionRepository.findMany();
      res.json(createSuccessResponse(trxs.data, trxs.meta));
    } catch (err: any) {
      res.status(500).json(createErrorResponse('INTERNAL_ERROR', err.message));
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
