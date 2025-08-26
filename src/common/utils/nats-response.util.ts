import { HttpException, HttpStatus } from '@nestjs/common';

export interface NatsResponse<T = any> {
  data?: T;
  status?: string;
  message?: string;
  error?: string | { vi: string; en: string };
  success?: boolean;
}

/**
 * Handle NATS response and extract data or throw HTTP error
 * @param natsResponse - The NATS response object
 * @param defaultErrorMessage - Default error message if none provided
 * @param defaultStatusCode - Default HTTP status code for errors
 * @returns The data from successful response
 */
export function handleNatsResponse<T>(
  natsResponse: NatsResponse<T> | T | null,
  defaultErrorMessage: string = 'Operation failed',
  defaultStatusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
): T {
  // Handle null responses
  if (natsResponse === null || natsResponse === undefined) {
    throw new HttpException(defaultErrorMessage, defaultStatusCode);
  }

  // Handle direct data responses (not wrapped in NatsResponse)
  if (
    !natsResponse.hasOwnProperty('success') &&
    !natsResponse.hasOwnProperty('data') &&
    !natsResponse.hasOwnProperty('error')
  ) {
    return natsResponse as T;
  }

  const response = natsResponse as NatsResponse<T>;

  // Check if response indicates failure
  if (response?.success === false || response?.error) {
    let errorMessage: string;

    // Handle different error formats
    if (typeof response.error === 'string') {
      errorMessage = response.error;
    } else if (typeof response.error === 'object' && response.error) {
      // Use English message if available, fallback to Vietnamese, then default
      errorMessage =
        response.error.en || response.error.vi || defaultErrorMessage;
    } else {
      errorMessage = response.message || defaultErrorMessage;
    }

    // Map common error patterns to appropriate HTTP status codes
    const statusCode = getHttpStatusFromError(errorMessage, defaultStatusCode);

    throw new HttpException(errorMessage, statusCode);
  }

  // Check if response has data
  if (response?.data !== undefined && response.data !== null) {
    return response.data;
  }

  // For responses without data but success status
  if (response?.status === 'success' || response?.message) {
    return response as any; // Return the entire response for success messages
  }

  // If no data and no clear success indicator, throw error
  throw new HttpException(
    response?.message || defaultErrorMessage,
    HttpStatus.INTERNAL_SERVER_ERROR,
  );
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
    return handleNatsResponse(
      natsResponse,
      defaultErrorMessage,
      defaultStatusCode,
    );
  } catch (error) {
    // If the promise itself failed, handle the error
    if (error instanceof HttpException) {
      throw error;
    }

    throw new HttpException(
      error?.message || defaultErrorMessage,
      defaultStatusCode,
    );
  }
}

/**
 * Map error messages to appropriate HTTP status codes
 */
function getHttpStatusFromError(
  errorMessage: string,
  defaultStatus: HttpStatus,
): HttpStatus {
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
  if (
    lowerError.includes('not found') ||
    lowerError.includes('does not exist') ||
    lowerError.includes('cannot find')
  ) {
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
  if (
    lowerError.includes('already exists') ||
    lowerError.includes('conflict') ||
    lowerError.includes('duplicate')
  ) {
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
 * Transform NATS response for API output (remove internal fields)
 */
export function transformNatsResponseForApi<T>(
  natsResponse: NatsResponse<T>,
): T | { message: string } {
  if (natsResponse?.success === false || natsResponse?.error) {
    let errorMessage: string;

    // Handle different error formats
    if (typeof natsResponse.error === 'string') {
      errorMessage = natsResponse.error;
    } else if (typeof natsResponse.error === 'object' && natsResponse.error) {
      errorMessage =
        natsResponse.error.en || natsResponse.error.vi || 'Operation failed';
    } else {
      errorMessage = natsResponse.message || 'Operation failed';
    }

    return { message: errorMessage };
  }

  if (natsResponse?.data !== undefined && natsResponse.data !== null) {
    return natsResponse.data;
  }

  return {
    message: natsResponse?.message || 'Operation completed successfully',
  };
}
