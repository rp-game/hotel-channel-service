import { PartialType } from '@nestjs/swagger';
import { CreateHousekeepingStaffDto } from './create-staff.dto';

export class UpdateStaffDto extends PartialType(CreateHousekeepingStaffDto) {}
