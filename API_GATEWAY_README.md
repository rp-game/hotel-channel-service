# SaziHotel API Gateway

API Gateway là một microservice trung gian, đóng vai trò là cổng vào duy nhất cho các client bên ngoài để tương tác với hệ thống SaziHotel. API Gateway này kết nối và định tuyến các yêu cầu đến Auth Service và User Service.

## Kiến trúc

API Gateway được thiết kế để:

1. **Định tuyến yêu cầu**: Chuyển tiếp các yêu cầu từ client đến microservice phù hợp
2. **Xác thực và Ủy quyền**: Xác thực token JWT và kiểm tra quyền truy cập
3. **Tài liệu API**: Cung cấp tài liệu Swagger cho toàn bộ hệ thống
4. **CORS**: Xử lý Cross-Origin Resource Sharing
5. **Validation**: Xác thực dữ liệu đầu vào

## Cấu hình

### Biến môi trường

Tạo file `.env` từ file `.env.example` và cấu hình các biến sau:

```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# Service URLs
AUTH_SERVICE_URL=http://localhost:3001
USER_SERVICE_URL=http://localhost:3002

# CORS Configuration
CORS_ORIGIN=*

# Swagger Configuration
SWAGGER_TITLE=SaziHotel API Gateway
SWAGGER_DESCRIPTION=API Gateway for the SaziHotel multi-tenant platform
SWAGGER_VERSION=1.0
SWAGGER_PATH=api/docs
```

## Cài đặt và Chạy

```bash
# Cài đặt dependencies
npm install

# Chạy ở chế độ development
npm run start:dev

# Chạy ở chế độ production
npm run start:prod
```

## API Endpoints

API Gateway cung cấp các endpoints sau:

### Authentication Endpoints

- `POST /api/auth/login`: Đăng nhập và nhận access token
- `POST /api/auth/refresh`: Làm mới access token bằng refresh token
- `GET /api/auth/validate-permission`: Xác thực quyền truy cập
- `POST /api/auth/policy`: Thêm policy mới
- `DELETE /api/auth/policy`: Xóa policy
- `POST /api/auth/role`: Thêm role cho user
- `DELETE /api/auth/role`: Xóa role của user

### User Endpoints

- `GET /api/users`: Lấy danh sách users
- `GET /api/users/:id`: Lấy thông tin user theo ID
- `POST /api/users`: Tạo user mới
- `PATCH /api/users/:id`: Cập nhật thông tin user
- `DELETE /api/users/:id`: Xóa user

### Tenant Endpoints

- `GET /api/tenants`: Lấy danh sách tenants
- `GET /api/tenants/:id`: Lấy thông tin tenant theo ID
- `POST /api/tenants`: Tạo tenant mới
- `PATCH /api/tenants/:id`: Cập nhật thông tin tenant
- `DELETE /api/tenants/:id`: Xóa tenant

## Tài liệu API

Tài liệu Swagger có sẵn tại: `http://localhost:3000/api/docs`

## Tích hợp với các Microservices khác

API Gateway được thiết kế để dễ dàng mở rộng và tích hợp với các microservices khác trong hệ thống SaziHotel. Để thêm một microservice mới:

1. Tạo module mới trong thư mục `src/`
2. Thêm service và controller tương ứng
3. Cập nhật biến môi trường với URL của microservice mới
4. Đăng ký module trong `app.module.ts`
5. Thêm tag mới trong cấu hình Swagger trong `main.ts`

## Bảo mật

API Gateway xử lý xác thực và ủy quyền cho toàn bộ hệ thống:

1. Xác thực JWT token từ Auth Service
2. Kiểm tra quyền truy cập dựa trên vai trò và tenant
3. Bảo vệ các endpoints nhạy cảm

## Lưu ý về Multi-tenant

API Gateway hỗ trợ kiến trúc multi-tenant của SaziHotel:

1. Chuyển tiếp thông tin tenant trong các yêu cầu
2. Hỗ trợ phân quyền dựa trên tenant
3. Định tuyến yêu cầu đến các tenant cụ thể khi cần thiết
