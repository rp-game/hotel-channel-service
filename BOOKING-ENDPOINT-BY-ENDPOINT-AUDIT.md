# Booking Controller - Endpoint-by-Endpoint Deep Audit

**Audit Date:** 2026-01-25
**Total Endpoints:** 21
**Methodology:** 5-Layer Deep Verification (Entity → Service → Handler → Contract → API Gateway)

---

## ENDPOINTS LIST

1. ⏳ POST /bookings - Create a new booking
2. ⏸️ GET /bookings - Find bookings with filters
3. ⏸️ GET /bookings/stats/summary - Get booking statistics summary
4. ⏸️ GET /bookings/stats - Get booking statistics
5. ⏸️ GET /bookings/pending-checkins - Get bookings pending check-in
6. ⏸️ GET /bookings/calendar - Get booking calendar data
7. ⏸️ GET /bookings/:id - Get booking by ID
8. ⏸️ PUT /bookings/:id - Update booking
9. ⏸️ DELETE /bookings/:id - Cancel booking
10. ⏸️ POST /bookings/:id/check-in - Check in a booking
11. ⏸️ POST /bookings/:id/check-out - Check out a booking
12. ⏸️ GET /bookings/:id/room-assignment-history - Get room assignment history
13. ⏸️ POST /bookings/:id/reassign-room - Reassign booking to different room
14. ⏸️ POST /bookings/:id/services - Add service to booking
15. ⏸️ POST /bookings/:id/payments - Add payment to booking
16. ⏸️ GET /bookings/recent-activities - Get recent booking activities
17. ⏸️ POST /bookings/:id/move - Move booking to different dates/room
18. ⏸️ POST /bookings/smart-search - Smart booking search with AI
19. ⏸️ POST /bookings/smart-create - Create smart booking with AI
20. ⏸️ GET /bookings/guest-email - Get guest email by booking details
21. ⏸️ GET /bookings/search-by-phone - Search guests by phone number

---

## ENDPOINT 1: POST /bookings - Create a new booking

### 📍 Location
- Controller: `/api-gateway/src/booking/booking.controller.ts:88-135`
- Service: `/api-gateway/src/booking/booking.service.ts`
- NATS Pattern: `bookings.create`

### 🔍 5-LAYER DEEP VERIFICATION

#### **Layer 1: Database Entity (Booking Service)**
**Location:** `/booking-service/src/common/entities/booking.entity.ts`

Searching for Booking entity structure...
