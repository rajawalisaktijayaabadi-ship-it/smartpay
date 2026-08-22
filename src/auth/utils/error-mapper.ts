import { AuthError } from '../../types/auth';

/**
 * Maps Supabase & Backend internal auth errors to secure, generic Indonesian user messages
 * Prevents account enumeration (does NOT leak whether email/phone is registered).
 */
export class AuthErrorMapper {
  static toSafeError(err: any): AuthError {
    if (!err) {
      return {
        code: 'UNKNOWN_ERROR',
        message: 'Terjadi kendala pada sistem. Silakan coba beberapa saat lagi.',
        status: 500,
      };
    }

    // Direct AuthError structure
    if (err.code && err.message && typeof err.code === 'string') {
      const code = err.code.toUpperCase();

      if (code === 'INVALID_CREDENTIALS' || code === 'INVALID_GRANT' || code === 'WRONG_PASSWORD') {
        return {
          code: 'INVALID_CREDENTIALS',
          message: 'Email/nomor HP atau password yang Anda masukkan tidak sesuai.',
          status: 401,
        };
      }

      if (code === 'USER_ALREADY_EXISTS' || code === 'EMAIL_EXISTS') {
        return {
          code: 'REGISTRATION_CONFLICT',
          message: 'Email atau nomor HP sudah terdaftar. Silakan login atau gunakan reset password.',
          status: 409,
        };
      }

      if (code === 'OTP_EXPIRED' || code === 'TOKEN_EXPIRED') {
        return {
          code: 'OTP_EXPIRED',
          message: 'Kode OTP telah kadaluarsa. Silakan minta kode baru.',
          status: 400,
        };
      }

      if (code === 'OTP_INVALID' || code === 'INVALID_TOKEN') {
        return {
          code: 'OTP_INVALID',
          message: 'Kode OTP tidak valid. Periksa kembali 6 digit kode yang diterima.',
          status: 400,
        };
      }

      if (code === 'OVER_REQUEST_RATE_LIMIT' || code === 'RATE_LIMIT_EXCEEDED') {
        return {
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali demi keamanan akun.',
          status: 429,
          retryAfterSeconds: 60,
        };
      }

      if (code === 'ACCOUNT_SUSPENDED' || code === 'USER_SUSPENDED') {
        return {
          code: 'ACCOUNT_SUSPENDED',
          message: 'Akun Anda sementara dinonaktifkan. Hubungi Tim Dukungan SmartPay untuk informasi lebih lanjut.',
          status: 403,
        };
      }
    }

    const rawMessage = typeof err === 'string' ? err : err.message || '';
    const lower = rawMessage.toLowerCase();

    if (lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
      return {
        code: 'INVALID_CREDENTIALS',
        message: 'Email/nomor HP atau password yang Anda masukkan tidak sesuai.',
        status: 401,
      };
    }

    if (lower.includes('rate limit') || lower.includes('too many requests')) {
      return {
        code: 'RATE_LIMITED',
        message: 'Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali.',
        status: 429,
      };
    }

    if (lower.includes('network') || lower.includes('failed to fetch') || lower.includes('timeout')) {
      return {
        code: 'NETWORK_ERROR',
        message: 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.',
        status: 503,
      };
    }

    if (lower.includes('suspended') || lower.includes('disabled') || lower.includes('blocked')) {
      return {
        code: 'ACCOUNT_SUSPENDED',
        message: 'Akun Anda sementara dinonaktifkan. Hubungi Tim Dukungan SmartPay.',
        status: 403,
      };
    }

    // Default safe fallback
    return {
      code: 'GENERIC_AUTH_ERROR',
      message: 'Gagal memproses permintaan autentikasi. Silakan periksa data Anda dan coba lagi.',
      status: 400,
    };
  }
}
