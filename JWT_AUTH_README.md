# JWT Authentication và Authorization trong API Gateway

## Tổng quan

API Gateway của SaziHotel đã được tích hợp với JWT (JSON Web Token) để xác thực và phân quyền cho tất cả các requests đến từ các client. Hệ thống này đảm bảo rằng:

1. Chỉ những người dùng đã xác thực mới có thể truy cập các API được bảo vệ
2. Người dùng chỉ có thể truy cập các tài nguyên phù hợp với vai trò của họ
3. Thông tin tenant và hotel được trích xuất từ token để đảm bảo phân tách dữ liệu giữa các tenant

## Cấu trúc JWT Payload

```typescript
{
  sub: string;         // userId
  email: string;
  roles: string[];     // Array of role names
  tenantId?: string;   // ID của tenant nếu người dùng thuộc về một tenant cụ thể
  hotelId?: string;    // ID của khách sạn nếu người dùng thuộc về một khách sạn cụ thể
  iat?: number;        // Issued at timestamp
  exp?: number;        // Expiration timestamp
  jti?: string;        // JWT ID
  iss?: string;        // Issuer
  aud?: string;        // Audience
}
```

## Các thành phần chính

### 1. JWT Strategy

`JwtStrategy` là một Passport strategy được cấu hình để xác thực JWT tokens. Nó trích xuất token từ Authorization header và xác thực nó bằng cách sử dụng secret key từ cấu hình.

### 2. Guards

#### JwtAuthGuard

`JwtAuthGuard` bảo vệ các routes yêu cầu xác thực. Nó được áp dụng toàn cục thông qua `APP_GUARD` trong `AppModule`, nhưng có thể bỏ qua cho các routes được đánh dấu là `@Public()`.

#### RolesGuard

`RolesGuard` kiểm tra xem người dùng có vai trò cần thiết để truy cập một route cụ thể không. Nó sử dụng decorator `@Roles()` để xác định các vai trò được phép.

#### TenantGuard

`TenantGuard` đảm bảo rằng người dùng chỉ có thể truy cập dữ liệu của tenant mà họ thuộc về. Điều này đặc biệt quan trọng trong hệ thống multi-tenant.

### 3. Decorators

#### @Public()

Đánh dấu một route là công khai, không yêu cầu xác thực JWT.

```typescript
@Public()
@Post('login')
async login(@Body() authUserDto: any) {
  return this.authService.login(authUserDto);
}
```

#### @Roles()

Xác định các vai trò cần thiết để truy cập một route.

```typescript
@Roles('system_administrator', 'hotel_manager')
@Get('users')
async getUsers() {
  return this.usersService.findAll();
}
```

### 4. Middleware

`JwtExtractionMiddleware` trích xuất thông tin từ JWT token và thêm vào request headers để các microservices phía sau có thể sử dụng.

## Luồng xác thực và phân quyền

1. Client gửi request với JWT token trong Authorization header
2. `JwtExtractionMiddleware` trích xuất thông tin từ token và thêm vào request
3. `JwtAuthGuard` xác thực token (trừ khi route được đánh dấu là `@Public()`)
4. `RolesGuard` kiểm tra xem người dùng có vai trò cần thiết không
5. `TenantGuard` đảm bảo người dùng chỉ truy cập dữ liệu của tenant mà họ thuộc về
6. Nếu tất cả các kiểm tra đều thành công, request được chuyển tiếp đến controller tương ứng

## Cấu hình

Các biến môi trường liên quan đến JWT:

```
JWT_SECRET=your-secret-key
JWT_EXPIRATION=1h
JWT_REFRESH_EXPIRATION=7d
```

## Các endpoints không yêu cầu xác thực

Các endpoints sau đã được đánh dấu là `@Public()` và không yêu cầu JWT token:

- `POST /auth/login`: Đăng nhập và nhận JWT token
- `POST /auth/refresh`: Làm mới access token bằng refresh token

## Phân quyền theo vai trò

Hệ thống hỗ trợ các vai trò sau:

- `system_administrator`: Quản trị viên hệ thống với quyền truy cập đầy đủ
- `hotel_chain_manager`: Quản lý chuỗi khách sạn
- `hotel_manager`: Quản lý khách sạn đơn lẻ
- `receptionist`: Nhân viên lễ tân
- `night_shift_staff`: Nhân viên ca đêm
- `housekeeping_manager`: Quản lý vệ sinh
- `housekeeping_staff`: Nhân viên vệ sinh
- `accounting`: Nhân viên kế toán
- `crm_manager`: Quản lý quan hệ khách hàng
- `service_staff`: Nhân viên dịch vụ

## Sử dụng trong Swagger

API Gateway đã được cấu hình với Swagger UI để hỗ trợ xác thực JWT. Người dùng có thể nhập JWT token vào trường "Authorize" để thực hiện các API calls được bảo vệ.

## Kiểm thử

Để kiểm thử JWT authentication, bạn có thể sử dụng các HTTP requests trong file `test/api-gateway.http`:

1. Đầu tiên, gọi `POST /auth/login` để nhận JWT token
2. Sử dụng token nhận được để gọi các API khác với header `Authorization: Bearer {token}`
