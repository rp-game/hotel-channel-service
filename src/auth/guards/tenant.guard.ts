import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import {
  FindTenantByIdNatsRequest,
  FindTenantByIdNatsResponse
} from '@hotel/contracts/user/nats';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(@Inject('USER_SERVICE') private userServiceClient: ClientProxy) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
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
    if (user.tenantId === requestTenantId) {
      return true;
    }

    // Nếu là CHAIN_OWNER, kiểm tra xem requestTenantId có phải là child tenant không
    if (user.roles && user.roles.includes('CHAIN_OWNER')) {
      try {
        const payload: FindTenantByIdNatsRequest = { id: requestTenantId };

        const response = await firstValueFrom(
          this.userServiceClient.send<FindTenantByIdNatsResponse, FindTenantByIdNatsRequest>(
            'tenants.findById',
            payload
          ),
        );

        // Nếu target tenant là child của user's chain
        if (response.success && response.data && (response.data.parentId === user.tenantId || response.data.chainId === user.tenantId)) {
          return true;
        }
      } catch (error) {
        // Nếu không tìm thấy tenant hoặc có lỗi, tiếp tục check
      }
    }

    throw new ForbiddenException('You do not have access to this tenant');
  }
}
