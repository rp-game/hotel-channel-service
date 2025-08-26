import {
  Injectable,
  ExecutionContext,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor() {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    this.logger.debug(
      'JwtAuthGuard canActivate - Starting authentication check',
    );

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    // If no token is provided, allow request to continue as guest user
    if (!token) {
      this.logger.debug('No JWT token provided, continuing as guest user');
      return true;
    }

    this.logger.debug('JWT token found, proceeding with authentication');
    // Use default JWT authentication
    return super.canActivate(context);
  }

  // Hàm trích xuất token từ header
  private extractTokenFromHeader(request: any): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return undefined;
    }
    return authHeader.substring(7); // Remove 'Bearer ' prefix
  }

  // Override handleRequest để cung cấp thông tin lỗi chi tiết hơn
  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    this.logger.debug(`JWT Debug - Token present: ${!!token}`);
    this.logger.debug(`JWT Debug - Error: ${err?.message || 'None'}`);
    this.logger.debug(`JWT Debug - User: ${user ? `${user.email}` : 'None'}`);
    this.logger.debug(`JWT Debug - Info: ${info?.message || 'None'}`);

    // If no token was provided, this is expected for guest users
    if (!token) {
      this.logger.debug('No token provided - guest access');
      return null; // Return null, let Casbin handle as guest
    }

    // If token was provided but authentication failed, throw error
    if (err || !user) {
      this.logger.error(
        `Authentication failed: ${err?.message || info?.message || 'Unknown error'}`,
      );
      throw (
        err ||
        new UnauthorizedException('Unauthorized access - Invalid JWT token')
      );
    }

    this.logger.debug(`Authentication successful for user: ${user.email}`);
    return user;
  }
}
