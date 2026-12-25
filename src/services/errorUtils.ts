import { AppException, type AppError, type ErrorCode } from '../types/domain';

export function toAppError(
  error: unknown,
  fallbackCode: ErrorCode = 'AI_SCHEMA_INVALID',
  fallbackMessage = '操作發生未預期錯誤，已保留既有資料。',
): AppError {
  if (error instanceof AppException) {
    return error.appError;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return {
      error: {
        code: fallbackCode,
        message: error.message,
        retryable: false,
      },
    };
  }
  return {
    error: {
      code: fallbackCode,
      message: fallbackMessage,
      retryable: false,
    },
  };
}
