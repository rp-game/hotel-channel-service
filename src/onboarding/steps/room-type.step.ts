import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, RoomTypeYaml } from '../onboarding.interfaces';

@Injectable()
export class RoomTypeStep {
  private readonly logger = new Logger(RoomTypeStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    roomTypes: RoomTypeYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    for (const rt of roomTypes) {
      try {
        await this.createRoomType(rt, ctx);
      } catch (e) {
        ctx.errors.push({
          step: 'room-type',
          message: `Failed to create room type "${rt.name}": ${e.message}`,
        });
        // Skip this room type and continue
      }
    }
  }

  private async createRoomType(
    rt: RoomTypeYaml,
    ctx: OnboardingContext,
  ): Promise<void> {
    const payload = this.mapper.mapRoomType(rt, ctx.tenantId, ctx.hotelId);

    this.logger.log(`Creating room type: ${rt.name}`);

    const response = await firstValueFrom(
      this.natsClient.send('inventory.roomTypes.create', payload),
    );

    if (!response?.success || !response?.data) {
      throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
    }

    const roomTypeId = response.data.id;
    ctx.roomTypeMap.set(rt.name, roomTypeId);
    ctx.created.push({
      step: 'room-type',
      entityType: 'RoomType',
      id: roomTypeId,
      name: rt.name,
    });

    this.logger.log(`Room type created: ${rt.name} → ${roomTypeId}`);

    // Create individual rooms
    for (const room of rt.rooms || []) {
      try {
        await this.createRoom(room, roomTypeId, ctx);
      } catch (e) {
        ctx.errors.push({
          step: 'room',
          message: `Failed to create room "${room.room_number}": ${e.message}`,
        });
      }
    }
  }

  private async createRoom(
    room: { room_number: string; floor: number },
    roomTypeId: string,
    ctx: OnboardingContext,
  ): Promise<void> {
    const payload = {
      tenantId: ctx.tenantId,
      hotelId: ctx.hotelId,
      roomNumber: room.room_number,
      roomTypeId,
      floor: room.floor,
    };

    const response = await firstValueFrom(
      this.natsClient.send('inventory.rooms.create', payload),
    );

    if (!response?.success || !response?.data) {
      throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
    }

    ctx.created.push({
      step: 'room',
      entityType: 'Room',
      id: response.data.id,
      name: room.room_number,
    });
  }
}
