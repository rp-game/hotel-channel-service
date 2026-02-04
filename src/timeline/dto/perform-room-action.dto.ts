/**
 * PerformRoomActionDto
 * Request body for performing actions on room timeline blocks
 */
export class PerformRoomActionDto {
  /**
   * Type of action to perform on the room
   * @example "checkin"
   */
  action: 'confirm' | 'checkin' | 'checkout' | 'cancel' | 'details' | 'modify' | 'extend';

  /**
   * ID of the booking associated with this action
   * Required for most actions
   * @example "booking-123"
   */
  bookingId?: string;

  /**
   * Additional metadata for the action
   */
  data?: {
    /**
     * Notes or comments for the action
     * @example "Guest requested late checkout"
     */
    notes?: string;

    /**
     * Reason for the action (e.g., cancellation reason)
     * @example "Guest requested cancellation due to flight delay"
     */
    reason?: string;

    /**
     * Date to extend the booking to (for extend action)
     * @example "2026-01-28"
     */
    extendToDate?: string;

    /**
     * Guest information object (for modify action)
     */
    guestDetails?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      nationality?: string;
      idNumber?: string;
      [key: string]: any;
    };
  };
}
