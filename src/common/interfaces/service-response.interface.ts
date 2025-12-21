export interface ServiceResponse<T = any> {
  success?: boolean; // For compatibility with NatsResponse
  statusCode: number;
  message?: string;
  data?: T;
  error?: string;
}
