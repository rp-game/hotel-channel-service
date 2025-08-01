import { Injectable, ExecutionContext, Logger, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);
  
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    this.logger.debug('JwtAuthGuard canActivate - Starting authentication check');
    
    // Kiểm tra xem route có được đánh dấu là public không
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    this.logger.debug(`JwtAuthGuard canActivate - Route is public: ${isPublic}`);

    // Nếu route là public, cho phép truy cập mà không cần xác thực
    if (isPublic) {
      return true;
    }
    
    this.logger.debug('JwtAuthGuard canActivate - Route requires authentication, checking JWT');

    // Sử dụng xác thực JWT mặc định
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
    
    // Log all headers để debug
    this.logger.debug(`JWT Debug - All headers: ${JSON.stringify(request.headers)}`);
    this.logger.debug(`JWT Debug - Authorization header: ${request.headers.authorization}`);
    this.logger.debug(`JWT Debug - Token extracted: ${token ? token.substring(0, 50) + '...' : 'None'}`);
    this.logger.debug(`JWT Debug - Token present: ${!!token}`);
    
    if (token) {
      this.logger.debug(`JWT Debug - Token length: ${token.length}`);
      this.logger.debug(`JWT Debug - Token first 50 chars: ${token.substring(0, 50)}`);
      this.logger.debug(`JWT Debug - Token last 50 chars: ${token.substring(token.length - 50)}`);
    }
    
    this.logger.debug(`JWT Debug - Error: ${err?.message || 'None'}`);
    this.logger.debug(`JWT Debug - User: ${user ? `${user.email}` : 'None'}`);
    this.logger.debug(`JWT Debug - Info: ${info?.message || 'None'}`);
    
    if (err || !user) {
      this.logger.error(`Authentication failed: ${err?.message || info?.message || 'Unknown error'}`);
      throw err || new UnauthorizedException('Unauthorized access - Invalid or missing JWT token');
    }
    this.logger.debug(`Authentication successful for user: ${user.email}`);
    return user;
  }
}
