export const appConfig = {
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV !== 'production',
  name: process.env.APP_NAME || 'SmartPay Ecosystem',
  url: process.env.APP_URL || 'http://localhost:3000',
  port: parseInt(process.env.APP_PORT || '3000', 10),
  locale: process.env.APP_LOCALE || 'id-ID',
  timezone: process.env.APP_TIMEZONE || 'Asia/Jakarta',
  apiPrefix: '/api',
};
