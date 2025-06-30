import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { catchError, firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { CreateAmenityDto } from './dtos/create-amenity.dto';
import { UpdateAmenityDto } from './dtos/update-amenity.dto';
import { CreateCleaningTaskDto } from './dtos/create-cleaning-task.dto';
import { UpdateCleaningTaskDto } from './dtos/update-cleaning-task.dto';
import { CreateStaffDto } from './dtos/create-staff.dto';
import { UpdateStaffDto } from './dtos/update-staff.dto';

@Injectable()
export class HousekeepingService {
  private readonly logger = new Logger(HousekeepingService.name);
  private baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('HOUSEKEEPING_SERVICE_URL') || 'http://localhost:3003';
  }

  private async handleRequest(method: string, path: string, params?: any, body?: any) {
    try {
      const requestConfig = { params, data: body };
      const { data } = await firstValueFrom(
        this.httpService.request({
          method,
          url: `${this.baseUrl}${path}`,
          ...requestConfig,
        }).pipe(
          catchError((error: AxiosError) => {
            this.logger.error(`Error ${method}ing ${path}: ${error.message}`, error.stack);
            throw error;
          }),
        ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to ${method.toLowerCase()} ${path}: ${error.message}`);
      throw error;
    }
  }

  // Amenity Endpoints
  createAmenity(createAmenityDto: CreateAmenityDto) {
    return this.handleRequest('POST', '/amenities', undefined, createAmenityDto);
  }

  findAllAmenities(tenantId: string, hotelId: string, category?: string, options?: { page?: number, limit?: number }) {
    return this.handleRequest('GET', '/amenities', { tenantId, hotelId, category, ...options });
  }

  findOneAmenity(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('GET', `/amenities/${id}`, { tenantId, hotelId });
  }

  updateAmenity(id: string, updateAmenityDto: UpdateAmenityDto, tenantId: string, hotelId: string) {
    return this.handleRequest('PATCH', `/amenities/${id}`, { tenantId, hotelId }, updateAmenityDto);
  }

  removeAmenity(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('DELETE', `/amenities/${id}`, { tenantId, hotelId });
  }

  // Cleaning Task Endpoints
  createCleaningTask(createCleaningTaskDto: CreateCleaningTaskDto) {
    return this.handleRequest('POST', '/cleaning-tasks', undefined, createCleaningTaskDto);
  }

  findAllCleaningTasks(tenantId: string, hotelId: string, filters: any) {
    return this.handleRequest('GET', '/cleaning-tasks', { tenantId, hotelId, ...filters });
  }

  findOneCleaningTask(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('GET', `/cleaning-tasks/${id}`, { tenantId, hotelId });
  }

  updateCleaningTask(id: string, updateCleaningTaskDto: UpdateCleaningTaskDto, tenantId: string, hotelId: string) {
    return this.handleRequest('PATCH', `/cleaning-tasks/${id}`, { tenantId, hotelId }, updateCleaningTaskDto);
  }

  removeCleaningTask(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('DELETE', `/cleaning-tasks/${id}`, { tenantId, hotelId });
  }

  // Staff Endpoints
  createStaff(createStaffDto: CreateStaffDto) {
    return this.handleRequest('POST', '/staff', undefined, createStaffDto);
  }

  findAllStaff(tenantId: string, hotelId: string, options?: { page?: number, limit?: number }) {
    return this.handleRequest('GET', '/staff', { tenantId, hotelId, ...options });
  }

  findOneStaff(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('GET', `/staff/${id}`, { tenantId, hotelId });
  }

  updateStaff(id: string, updateStaffDto: UpdateStaffDto, tenantId: string, hotelId: string) {
    return this.handleRequest('PATCH', `/staff/${id}`, { tenantId, hotelId }, updateStaffDto);
  }

  removeStaff(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('DELETE', `/staff/${id}`, { tenantId, hotelId });
  }

  // Automation Endpoints
  handleCheckoutAutomation(roomId: string, tenantId: string, hotelId: string, checkoutTime: string, config?: any) {
    return this.handleRequest('POST', `/automation/checkout/${roomId}`, undefined, { tenantId, hotelId, checkoutTime, config });
  }

  handleCheckinAutomation(roomId: string, tenantId: string, hotelId: string, checkinTime: string, config?: any) {
    return this.handleRequest('POST', `/automation/checkin/${roomId}`, undefined, { tenantId, hotelId, checkinTime, config });
  }

  autoAssignTask(taskId: string, tenantId: string, hotelId: string, strategy?: string) {
    return this.handleRequest('POST', `/automation/assign-task/${taskId}`, undefined, { tenantId, hotelId, strategy });
  }

  triggerAutoAssignment(tenantId: string, hotelId: string) {
    return this.handleRequest('POST', '/automation/trigger-assignment', undefined, { tenantId, hotelId });
  }

  triggerAutoTaskCreation(tenantId: string, hotelId: string) {
    return this.handleRequest('POST', '/automation/trigger-task-creation', undefined, { tenantId, hotelId });
  }

  getAutomationStatus(tenantId: string, hotelId: string) {
    return this.handleRequest('GET', '/automation/status', { tenantId, hotelId });
  }
}
