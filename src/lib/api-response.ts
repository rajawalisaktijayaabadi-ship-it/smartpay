import { ApiSuccessResponse, ApiErrorResponse, ApiErrorCode } from '../types/api';
import { PaginationMeta } from '../types/common';

export function createSuccessResponse<T>(
  data: T,
  meta?: PaginationMeta | Record<string, unknown>
): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
    meta,
    timestamp: new Date().toISOString(),
  };
}

export function createErrorResponse(
  code: ApiErrorCode | string,
  message: string,
  details?: Record<string, unknown> | Array<{ field?: string; message: string }>
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
    timestamp: new Date().toISOString(),
  };
}
