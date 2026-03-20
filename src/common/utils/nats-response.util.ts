import { HttpException, HttpStatus } from '@nestjs/common';
import { NatsResponse as ContractsNatsResponse } from '@hotel/contracts/common';

/**
 * Extended NatsResponse interface that maintains backward compatibility
 * while using the canonical NatsResponse from @hotel/contracts
 *
 * Allows error to be either string (legacy) or object with vi/en messages
 */
export interface NatsResponse<T = any> extends ContractsNatsResponse<T> {
  error?: string | { vi: string; en: string };
}

/**
 * Handle NATS response and extract data or throw HTTP error
 * Supports both NatsResponse and ServiceResponse types
 * @param natsResponse - The NATS response object
 * @param defaultErrorMessage - Default error message if none provided
 * @param defaultStatusCode - Default HTTP status code for errors
 * @returns The data from successful response
 */
export function handleNatsResponse<T = unknown>(
  natsResponse: NatsResponse<T> | { statusCode: number; data?: T; error?: string; message?: string } | null,
  defaultErrorMessage: string = 'Operation failed',
  defaultStatusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
): T {
  // Handle null responses
  if (!natsResponse) {
    throw new HttpException(defaultErrorMessage, defaultStatusCode);
  }

  // Determine if response indicates success
  // Check for NatsResponse.success or HTTP statusCode < 400
  const isSuccess = (natsResponse as any).success !== false && (!(natsResponse as any).statusCode || (natsResponse as any).statusCode < 400);

  // Check if response indicates failure
  if (!isSuccess) {
    let errorMessage: string = '';

    // Handle different error formats
    if (typeof (natsResponse as any).error === 'string') {
      errorMessage = (natsResponse as any).error;
    } else if (typeof (natsResponse as any).error === 'object' && (natsResponse as any).error) {
      // Use English message if available, fallback to Vietnamese, then default
      errorMessage = (natsResponse as any).error.en || (natsResponse as any).error.vi || defaultErrorMessage;
    } else if (typeof (natsResponse as any).message === 'string') {
      errorMessage = (natsResponse as any).message;
    } else if (typeof (natsResponse as any).message === 'object' && (natsResponse as any).message) {
      // Handle bilingual message object
      errorMessage = (natsResponse as any).message.en || (natsResponse as any).message.vi || defaultErrorMessage;
    }

    // Preserve structured error data (e.g. CREDIT_LIMIT_EXCEEDED with details)
    const errorData = (natsResponse as any).data;
    if (errorData?.code) {
      throw new HttpException(errorData, HttpStatus.BAD_REQUEST);
    }

    throw new HttpException(errorMessage || defaultErrorMessage, defaultStatusCode);
  }

  return (natsResponse as any).data as T;
}

/**
 * Handle NATS response for async operations (returns Observable/Promise)
 */
export async function handleNatsResponseAsync<T>(
  natsResponsePromise: Promise<NatsResponse<T>>,
  defaultErrorMessage: string = 'Operation failed',
  defaultStatusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
): Promise<T> {
  try {
    const natsResponse = await natsResponsePromise;
    return handleNatsResponse(natsResponse, defaultErrorMessage, defaultStatusCode);
  } catch (error) {
    // If the promise itself failed, handle the error
    if (error instanceof HttpException) {
      throw error;
    }

    throw new HttpException(error?.message || defaultErrorMessage, defaultStatusCode);
  }
}

/**
 * Map error messages to appropriate HTTP status codes
 */
function getHttpStatusFromError(errorMessage: string, defaultStatus: HttpStatus): HttpStatus {
  const lowerError = errorMessage.toLowerCase();

  // Authentication/Authorization errors
  if (
    lowerError.includes('unauthorized') ||
    lowerError.includes('invalid credentials') ||
    lowerError.includes('authentication failed')
  ) {
    return HttpStatus.UNAUTHORIZED;
  }

  if (
    lowerError.includes('forbidden') ||
    lowerError.includes('permission denied') ||
    lowerError.includes('access denied')
  ) {
    return HttpStatus.FORBIDDEN;
  }

  // Not found errors
  if (lowerError.includes('not found') || lowerError.includes('does not exist') || lowerError.includes('cannot find')) {
    return HttpStatus.NOT_FOUND;
  }

  // Validation errors
  if (
    lowerError.includes('validation') ||
    lowerError.includes('invalid') ||
    lowerError.includes('bad request') ||
    lowerError.includes('required field')
  ) {
    return HttpStatus.BAD_REQUEST;
  }

  // Conflict errors
  if (lowerError.includes('already exists') || lowerError.includes('conflict') || lowerError.includes('duplicate')) {
    return HttpStatus.CONFLICT;
  }

  // Service unavailable
  if (
    lowerError.includes('service unavailable') ||
    lowerError.includes('timeout') ||
    lowerError.includes('connection')
  ) {
    return HttpStatus.SERVICE_UNAVAILABLE;
  }

  return defaultStatus;
}

/**
 * Create standardized NATS error response
 * @param error - Error object or string
 * @param defaultMessage - Default error message
 * @returns Standardized NatsResponse with error
 */
export function natsMessageError<T>(error: any, defaultMessage: string = 'Operation failed'): NatsResponse<T> {
  return {
    success: false,
    error: error?.message || defaultMessage,
    data: undefined,
  };
}

/**
 * Create standardized NATS success response
 * @param data - Response data
 * @returns Standardized NatsResponse with success
 */
export function natsMessageSuccess<T>(data: T): NatsResponse<T> {
  return {
    success: true,
    data,
    error: undefined,
  };
}

/**
 * Re-export the canonical NatsResponse from @hotel/contracts for convenience
 * The NatsResponse interface in this file extends the canonical version from @hotel/contracts
 */
export { ContractsNatsResponse };
