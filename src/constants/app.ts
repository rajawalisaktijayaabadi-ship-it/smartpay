export const APP_CONFIG_CONSTANTS = {
  NAME: 'SmartPay Ecosystem',
  TAGLINE: 'Integrated Payment Gateway, PPOB, Digital Services & Smart AI Platform',
  VERSION: '1.0.0-PROMPT01',
  CURRENCY: 'IDR',
  DEFAULT_LOCALE: 'id-ID',
  TIMEZONE: 'Asia/Jakarta',
  SUPPORT_EMAIL: 'support@smartpay.id',
  SUPPORT_PHONE: '+62-21-5550-8888',
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
  },
  FINANCIAL: {
    MIN_TOPUP_AMOUNT: 10000,
    MAX_TOPUP_AMOUNT: 50000000,
    MIN_TRANSFER_AMOUNT: 10000,
    DEFAULT_EXPIRY_MINUTES: 60,
  },
} as const;
