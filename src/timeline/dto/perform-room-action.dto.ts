import { TimelineActionData } from '@hotel/contracts/booking/nats';

/**
 * PerformRoomActionDto
 * Request body for performing actions on room timeline blocks
 */
export class PerformRoomActionDto {
  action: 'confirm' | 'checkin' | 'checkout' | 'cancel' | 'details' | 'modify' | 'extend';
  bookingId?: string;
  data?: TimelineActionData;
}
