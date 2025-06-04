import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;
    
    // Nếu không có thông tin người dùng, từ chối truy cập
    if (!user) {
      return false;
    }
    
    // Lấy tenantId từ query params, body hoặc path params
    const requestTenantId = 
      request.query.tenantId || 
      (request.body && request.body.tenantId) || 
      request.params.tenantId;
    
    // Nếu không có tenantId trong request, cho phép truy cập
    if (!requestTenantId) {
      return true;
    }
    
    // Nếu người dùng không có tenantId (có thể là admin hệ thống), cho phép truy cập
    if (!user.tenantId) {
      return true;
    }
    
    // Kiểm tra xem tenantId trong request có khớp với tenantId của người dùng không
    if (user.tenantId !== requestTenantId) {
      throw new ForbiddenException('You do not have access to this tenant');
    }
    
    return true;
  }
}
