import { ApiErrorCode } from '../../types/api';

export class ApiError extends Error {
  public statusCode: number;
  public code: ApiErrorCode | string;
  public details?: Record<string, unknown> | Array<{ field?: string; message: string }>;

  constructor(
    statusCode: number,
    code: ApiErrorCode | string,
    message: string,
    details?: Record<string, unknown> | Array<{ field?: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message: string, details?: Record<string, unknown>) {
    return new ApiError(400, ApiErrorCode.VALIDATION_ERROR, message, details);
  }

  static unauthorized(message = 'Akses tidak diizinkan. Silakan login kembali.') {
    return new ApiError(401, ApiErrorCode.UNAUTHORIZED, message);
  }

  static forbidden(message = 'Anda tidak memiliki hak akses untuk operasi ini.') {
    return new ApiError(403, ApiErrorCode.FORBIDDEN, message);
  }

  static notFound(message = 'Resource tidak ditemukan.') {
    return new ApiError(404, ApiErrorCode.NOT_FOUND, message);
  }

  static conflict(message: string) {
    return new ApiError(409, ApiErrorCode.CONFLICT, message);
  }

  static providerError(message: string, details?: Record<string, unknown>) {
    return new ApiError(502, ApiErrorCode.PROVIDER_ERROR, message, details);
  }

  static internal(message = 'Terjadi kesalahan sistem internal. Tim kami sedang menanganinya.') {
    return new ApiError(500, ApiErrorCode.INTERNAL_ERROR, message);
  }
}
