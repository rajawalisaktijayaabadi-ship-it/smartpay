export const ROUTES = {
  // Public
  HOME: '/',
  PRODUCTS: '/products',
  PRICING: '/pricing',
  DOCS: '/docs',
  FAQ: '/faq',
  CONTACT: '/contact',

  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',

  // Customer Portal
  CUSTOMER: {
    DASHBOARD: '/customer',
    WALLET: '/customer/wallet',
    DEPOSIT: '/customer/deposit',
    PPOB: '/customer/ppob',
    TRAVEL: '/customer/travel',
    TRANSACTIONS: '/customer/transactions',
    PROFILE: '/customer/profile',
    AI_ASSISTANT: '/customer/ai-assistant',
  },

  // Merchant Portal
  MERCHANT: {
    DASHBOARD: '/merchant',
    PAYMENTS: '/merchant/payments',
    PAYMENT_LINKS: '/merchant/payment-links',
    API_KEYS: '/merchant/api-keys',
    WEBHOOKS: '/merchant/webhooks',
    SETTLEMENTS: '/merchant/settlements',
    ANALYTICS: '/merchant/analytics',
  },

  // Reseller Portal
  RESELLER: {
    DASHBOARD: '/reseller',
    AGENTS: '/reseller/agents',
    COMMISSIONS: '/reseller/commissions',
    MARKUP_RULES: '/reseller/markup-rules',
    PERFORMANCE: '/reseller/performance',
  },

  // Admin Portal
  ADMIN: {
    DASHBOARD: '/admin',
    USERS: '/admin/users',
    MERCHANTS: '/admin/merchants',
    PROVIDERS: '/admin/providers',
    ROUTING_RULES: '/admin/routing-rules',
    PRODUCTS: '/admin/products',
    TRANSACTIONS: '/admin/transactions',
    LEDGER_AUDIT: '/admin/ledger-audit',
    SETTLEMENTS: '/admin/settlements',
    RECONCILIATION: '/admin/reconciliation',
    FRAUD_RISK: '/admin/fraud-risk',
    CMS: '/admin/cms',
    SYSTEM_SETTINGS: '/admin/system-settings',
    AI_MONITOR: '/admin/ai-monitor',
  },
} as const;
