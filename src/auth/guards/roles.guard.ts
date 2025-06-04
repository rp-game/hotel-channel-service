import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Nếu không có yêu cầu về vai trò, cho phép truy cập
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    // Nếu không có thông tin người dùng, từ chối truy cập
    if (!user) {
      return false;
    }
    
    const payload = user as JwtPayload;
    
    // Kiểm tra xem người dùng có ít nhất một trong các vai trò yêu cầu không
    return requiredRoles.some((role) => payload.roles?.includes(role));
  }
}
