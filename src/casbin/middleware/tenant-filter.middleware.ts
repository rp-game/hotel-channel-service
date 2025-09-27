import { Injectable, NestMiddleware, Inject } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { TenantFilterConfig, TenantFilterRule } from '../interfaces/tenant-filter.interface';
import { CasbinResource } from '../interfaces/casbin.constants';

@Injectable()
export class TenantFilterMiddleware implements NestMiddleware {
  private tenantFilterConfig: TenantFilterConfig = {
    rules: [
      // Hotel management
      { resource: CasbinResource.HOTEL, filterField: 'tenantId', required: true },
      { resource: CasbinResource.ROOM, filterField: 'hotelId', required: true },
      { resource: CasbinResource.ROOM_TYPE, filterField: 'hotelId', required: true },
      
      // Booking management
      { resource: CasbinResource.BOOKING, filterField: 'tenantId', required: true },
      { resource: CasbinResource.RESERVATION, filterField: 'hotelId', required: true },
      
      // Customer management
      { resource: CasbinResource.CUSTOMER, filterField: 'tenantId', required: false },
      
      // Finance management
      { resource: CasbinResource.INVOICE, filterField: 'tenantId', required: true },
      { resource: CasbinResource.PAYMENT, filterField: 'tenantId', required: true },

      // Channel Management
      { resource: CasbinResource.CHANNEL_MANAGEMENT, filterField: 'tenantId', required: true },
    ],
    defaultTenantField: 'tenantId',
    defaultHotelField: 'hotelId',
  };

  constructor(private configService: ConfigService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const user = req.user as JwtPayload;

    // Nếu không có thông tin người dùng, chuyển tiếp request
    if (!user) {
      return next();
    }

    // Thêm thông tin tenant và hotel vào header
    if (user.tenantId) {
      req.headers['x-tenant-id'] = user.tenantId;
    }

    if (user.hotelId) {
      req.headers['x-hotel-id'] = user.hotelId;
    }

    // Xử lý lọc theo resource
    this.applyResourceFilters(req, user);

    next();
  }

  private applyResourceFilters(req: Request, user: JwtPayload): void {
    // Lấy resource từ URL path
    const urlPath = req.path;
    const pathSegments = urlPath.split('/').filter(segment => segment);
    
    // Nếu không có path segments, không cần lọc
    if (pathSegments.length === 0) {
      return;
    }

    // Tìm resource từ URL path
    const resourceName = this.getResourceFromPath(pathSegments);
    if (!resourceName) {
      return;
    }

    // Tìm quy tắc lọc cho resource này
    const filterRule = this.tenantFilterConfig.rules.find(
      rule => rule.resource === resourceName && 
             (!rule.applyToMethods || rule.applyToMethods.includes(req.method))
    );

    // Nếu không có quy tắc lọc, không cần lọc
    if (!filterRule) {
      return;
    }

    // Xác định giá trị cần lọc (tenantId hoặc hotelId)
    const filterValue = filterRule.filterField === this.tenantFilterConfig.defaultTenantField 
      ? user.tenantId 
      : user.hotelId;

    // Nếu không có giá trị lọc và quy tắc yêu cầu phải lọc, có thể trả về lỗi ở đây
    // Nhưng hiện tại chúng ta chỉ bỏ qua
    if (!filterValue && filterRule.required) {
      return;
    }

    // Áp dụng bộ lọc
    const paramName = filterRule.paramName || filterRule.filterField;

    // Nếu là GET request, thêm vào query params
    if (req.method === 'GET' && !req.query[paramName] && filterValue) {
      req.query[paramName] = filterValue;
    }

    // Nếu là POST/PUT/PATCH request, thêm vào body
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && !req.body[paramName] && filterValue) {
      req.body[paramName] = filterValue;
    }
  }

  private getResourceFromPath(pathSegments: string[]): string | null {
    // Danh sách các resource có thể có trong URL
    const possibleResources = Object.values(CasbinResource);
    
    // Tìm resource trong path segments
    for (const segment of pathSegments) {
      // Chuyển segment thành dạng chuẩn (lowercase, singular)
      const normalizedSegment = this.normalizeResourceName(segment);
      
      // Kiểm tra xem segment có phải là resource không
      const matchedResource = possibleResources.find(resource => 
        this.normalizeResourceName(resource) === normalizedSegment
      );
      
      if (matchedResource) {
        return matchedResource;
      }
    }
    
    return null;
  }

  private normalizeResourceName(name: string): string {
    // Chuyển về lowercase và loại bỏ s
    return name.toLowerCase().replace(/s$/, '');
  }
}
