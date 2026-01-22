import { StaffDto as ResponseStaffDto } from '../dto/housekeeping-response.dto';
import { StaffDto } from '@hotel/contracts/user/nats';

/**
 * Maps StaffDto from user-service NATS response to API response StaffDto
 *
 * Source (from user-service NATS): { id, fullName, email, phoneNumber, roles, position, staffStatus, tenantId, hotelId, departmentId }
 * Target (API response): { id, name, email, phone, role, position, status, isActive, department }
 */
export class StaffMapper {
  static toResponseDto(serviceStaff: StaffDto): ResponseStaffDto {
    const dto = new ResponseStaffDto();
    dto.id = serviceStaff.id;
    dto.name = serviceStaff.fullName || 'Unknown';
    dto.email = serviceStaff.email;
    dto.phone = serviceStaff.phoneNumber;
    dto.role = serviceStaff.roles?.[0] || 'HOUSEKEEPING_STAFF';
    dto.position = serviceStaff.position;
    dto.status = serviceStaff.staffStatus || 'ACTIVE';
    dto.isActive = serviceStaff.staffStatus === 'ACTIVE';
    dto.department = serviceStaff.departmentId || '';
    return dto;
  }

  static toResponseDtos(staffList: StaffDto[]): ResponseStaffDto[] {
    return staffList.map(staff => this.toResponseDto(staff));
  }
}
