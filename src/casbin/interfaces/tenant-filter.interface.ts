/**
 * Interface for tenant filter rules
 */

export interface TenantFilterRule {
  resource: string;       // Tên tài nguyên (ví dụ: 'hotel', 'room', 'booking')
  filterField: string;    // Tên trường để lọc (ví dụ: 'tenantId', 'hotelId')
  paramName?: string;     // Tên tham số trong URL (nếu khác với filterField)
  required?: boolean;     // Có bắt buộc phải lọc theo tenant không
  applyToMethods?: string[]; // Các phương thức HTTP áp dụng (mặc định là tất cả)
}

export interface TenantFilterConfig {
  rules: TenantFilterRule[];
  defaultTenantField: string; // Tên trường mặc định cho tenant (thường là 'tenantId')
  defaultHotelField: string;  // Tên trường mặc định cho hotel (thường là 'hotelId')
}
