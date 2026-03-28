export interface JwtPayload {
  sub: string; // userId
  email: string;
  fullName?: string; // Display name (firstName + lastName)
  roles: string[]; // Array of role names
  tenantId?: string; // ID của tenant nếu người dùng thuộc về một tenant cụ thể
  hotelId?: string; // ID của khách sạn nếu người dùng thuộc về một khách sạn cụ thể
  iat?: number; // Issued at timestamp
  exp?: number; // Expiration timestamp
  jti?: string; // JWT ID
  iss?: string; // Issuer
  aud?: string; // Audience
}
