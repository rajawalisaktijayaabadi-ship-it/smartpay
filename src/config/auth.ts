export const authConfig = {
  jwtSecret: process.env.JWT_SECRET || 'default-smartpay-dev-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: 'smartpay_session',
  pinMaxAttempts: 3,
  otpExpirySeconds: 300,
};

export const paymentConfig = {
  environment: (process.env.PAYMENT_ENVIRONMENT || 'sandbox') as 'sandbox' | 'production',
  ppobEnvironment: (process.env.PPOB_ENVIRONMENT || 'sandbox') as 'sandbox' | 'production',
  qrisFeePercent: 0.7, // standard 0.7% BI QRIS
  vaFeeFixed: 4000,
  minDeposit: 10000,
  maxDeposit: 50000000,
};

export const providerConfig = {
  defaultTimeoutMs: 15000,
  maxRetryAttempts: 3,
  exponentialBackoffBaseMs: 500,
  failoverEnabled: true,
};

export const aiConfig = {
  apiKey: process.env.GEMINI_API_KEY || '',
  model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  maxTokens: 2048,
  temperature: 0.7,
  isAvailable: Boolean(process.env.GEMINI_API_KEY),
};
