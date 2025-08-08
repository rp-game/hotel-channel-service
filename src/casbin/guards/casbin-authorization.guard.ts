import { Injectable, CanActivate, ExecutionContext, Inject, Logger, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CASBIN_ENFORCER } from '../casbin.constants';
import { Enforcer } from 'casbin';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { CasbinInfo } from '../interfaces/casbin-info.interface';
import { Request } from 'express';

@Injectable()
export class CasbinAuthorizationGuard implements CanActivate {
  private readonly logger = new Logger(CasbinAuthorizationGuard.name);

  constructor(
    private readonly reflector: Reflector,
    @Inject(CASBIN_ENFORCER) private readonly enforcer: Enforcer,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Lấy resource và action từ metadata
    const resource = this.reflector.getAllAndOverride<string>('resource', [
      context.getHandler(),
      context.getClass(),
    ]);

    const action = this.reflector.getAllAndOverride<string>('action', [
      context.getHandler(),
      context.getClass(),
    ]);

    // Nếu không có resource hoặc action, cho phép truy cập
    if (!resource || !action) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    // Nếu không có thông tin người dùng, tạo guest user
    let effectiveUser: JwtPayload;
    if (!user) {
      this.logger.debug('No user information found, creating guest user context');
      effectiveUser = {
        sub: 'guest',
        email: 'guest@system',
        roles: ['guest'],
        tenantId: '*',
        hotelId: '*',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
      };
      // Add guest user to request for downstream use
      request.user = effectiveUser;
    } else {
      effectiveUser = user;
    }

    // Lấy tenant ID và hotel ID từ effectiveUser
    const tenant = effectiveUser.tenantId;
    const hotel = effectiveUser.hotelId;

    // Thêm thông tin Casbin vào request để các middleware và controller có thể sử dụng
    request.casbinInfo = {
      resource,
      action,
      tenant,
      hotel,
    } as CasbinInfo;

    // Nếu không có roles, từ chối truy cập
    if (!effectiveUser.roles || effectiveUser.roles.length === 0) {
      this.logger.warn(`User ${effectiveUser.sub} has no roles assigned`);
      throw new ForbiddenException('User has no roles assigned');
    }

    // Kiểm tra quyền truy cập cho từng role của effectiveUser
    for (const role of effectiveUser.roles) {
      // Trường hợp 1: Kiểm tra quyền với tenant và hotel cụ thể
      if (tenant && hotel) {
        const allowedWithBoth = await this.enforcer.enforce(role, resource, action, tenant, hotel);
        if (allowedWithBoth) {
          this.logger.log(`User with role ${role} is allowed to ${action} ${resource} in tenant ${tenant} and hotel ${hotel}`);
          return true;
        }
      }

      // Trường hợp 2: Kiểm tra quyền chỉ với tenant
      if (tenant) {
        const allowedWithTenant = await this.enforcer.enforce(role, resource, action, tenant, '*');
        if (allowedWithTenant) {
          this.logger.log(`User with role ${role} is allowed to ${action} ${resource} in tenant ${tenant}`);
          return true;
        }
      }

      // Trường hợp 3: Kiểm tra quyền chỉ với hotel
      if (hotel) {
        const allowedWithHotel = await this.enforcer.enforce(role, resource, action, '*', hotel);
        if (allowedWithHotel) {
          this.logger.log(`User with role ${role} is allowed to ${action} ${resource} in hotel ${hotel}`);
          return true;
        }
      }

      // Trường hợp 4: Kiểm tra quyền global (wildcard cho cả tenant và hotel)
      const allowedGlobally = await this.enforcer.enforce(role, resource, action, '*', '*');
      if (allowedGlobally) {
        this.logger.log(`User with role ${role} is allowed to ${action} ${resource} globally`);
        return true;
      }
    }

    this.logger.warn(`User ${effectiveUser.sub} with roles ${effectiveUser.roles.join(', ')} is not allowed to ${action} ${resource}`);
    throw new ForbiddenException(`You do not have permission to ${action} ${resource}`);
  }
}
