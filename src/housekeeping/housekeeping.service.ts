import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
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
    @Inject('HOUSEKEEPING_SERVICE') private readonly housekeepingClient: ClientProxy,
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
    @Inject('INVENTORY_SERVICE') private readonly inventoryClient: ClientProxy,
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

  // Cleaning Task Endpoints - Using NATS
  async createCleaningTask(createCleaningTaskDto: CreateCleaningTaskDto) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.cleaning-tasks.create', createCleaningTaskDto)
    );
  }

  async findAllCleaningTasks(tenantId: string, hotelId: string, filters: any) {
    const tasksResult = await firstValueFrom(
      this.housekeepingClient.send('housekeeping.cleaning-tasks.findAll', { tenantId, hotelId, ...filters })
    );

    console.log('getCleaningTaskStats: ', JSON.stringify(tasksResult))
    
    return tasksResult;
  }

  async getCleaningTaskStats(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.cleaning-tasks.stats', { tenantId, hotelId })
    );
  }

  async findOneCleaningTask(id: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.cleaning-tasks.findOne', { id, tenantId, hotelId })
    );
  }

  async updateCleaningTask(id: string, updateCleaningTaskDto: UpdateCleaningTaskDto, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.cleaning-tasks.update', { id, ...updateCleaningTaskDto, tenantId, hotelId })
    );
  }

  async removeCleaningTask(id: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.cleaning-tasks.remove', { id, tenantId, hotelId })
    );
  }

  // Staff Endpoints
  createStaff(createStaffDto: CreateStaffDto) {
    return this.handleRequest('POST', '/staff', undefined, createStaffDto);
  }

  findAllStaff(tenantId: string, hotelId: string, options?: { page?: number, limit?: number }) {
    return this.handleRequest('GET', '/staff', { tenantId, hotelId, ...options });
  }

  // Route staff requests to user service via NATS
  async findAllStaffFromUserService(hotelId: string, roles?: string) {
    try {
      const rolesArray = roles ? roles.split(',') : ['HOUSEKEEPING_STAFF', 'HOUSEKEEPING_MANAGER'];
      
      const staffData = await firstValueFrom(
        this.userClient.send('users.staff.findByHotel', { 
          hotelId,
          roles: rolesArray 
        })
      );
      
      // Transform the data to include fullName for compatibility
      const transformedData = staffData.map((staff: any) => ({
        ...staff,
        fullName: staff.fullName || `${staff.firstName} ${staff.lastName}`
      }));

      return { data: transformedData, total: transformedData.length };
    } catch (error) {
      this.logger.error(`Failed to fetch staff from user service via NATS: ${error.message}`);
      throw error;
    }
  }

  // Create staff via user service using NATS
  async createStaffViaUserService(createStaffDto: any) {
    try {
      // Extract first and last name from the full name
      const nameParts = createStaffDto.name.split(' ');
      const lastName = nameParts.pop() || '';
      const firstName = nameParts.join(' ');
      
      const userData = {
        email: createStaffDto.email || `staff_${Date.now()}@hotel.com`,
        firstName: firstName,
        lastName: lastName,
        position: createStaffDto.position,
        employeeId: `EMP${Math.floor(Math.random() * 10000)}`,
        hotelId: createStaffDto.hotelId,
        tenantId: createStaffDto.tenantId,
        roles: ['HOUSEKEEPING_STAFF'],
        staffStatus: createStaffDto.status || 'ACTIVE',
        isActive: true,
        password: 'Password123!' // Default password
      };
      
      const result = await firstValueFrom(
        this.userClient.send('users.staff.create', userData)
      );
      
      return result;
    } catch (error) {
      this.logger.error(`Failed to create staff via user service NATS: ${error.message}`);
      throw error;
    }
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

  // --- NATS-based methods for Week 6 frontend ---
  async getHousekeepingTasks(hotelId: string, date: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks', { hotelId, date })
    );
  }

  async updateTaskStatus(taskId: string, status: string, notes?: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.update', { taskId, status, notes })
    );
  }

  async assignTask(taskId: string, staffId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.assign', { taskId, staffId })
    );
  }

  async uploadTaskPhotos(taskId: string, photos: any[]) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos', { taskId, photos })
    );
  }

  async getPerformanceMetrics(hotelId: string, date: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.performance', { hotelId, date })
    );
  }

  async autoScheduleTasks(hotelId: string, date: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.automation.schedule', { hotelId, date })
    );
  }
}
