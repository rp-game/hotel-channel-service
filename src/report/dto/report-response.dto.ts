import { ApiProperty } from '@nestjs/swagger';

export class ReportBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class OccupancyReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Occupancy report data' })
  data: {
    totalRooms: number;
    occupiedRooms: number;
    availableRooms: number;
    occupancyRate: number;
    averageDailyRate: number;
    revenuePAR: number;
    periodData: Array<{
      date: string;
      occupiedRooms: number;
      totalRooms: number;
      occupancyRate: number;
      revenue: number;
    }>;
  };
}

export class RevenueReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Revenue report data' })
  data: {
    totalRevenue: number;
    roomRevenue: number;
    serviceRevenue: number;
    taxRevenue: number;
    averageDailyRate: number;
    revenuePAR: number;
    growthRate: number;
    dailyBreakdown: Array<{
      date: string;
      roomRevenue: number;
      serviceRevenue: number;
      totalRevenue: number;
    }>;
    monthlyTrend: Array<{
      month: string;
      revenue: number;
      growthRate: number;
    }>;
  };
}

export class BookingReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Booking report data' })
  data: {
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    noShowBookings: number;
    cancellationRate: number;
    noShowRate: number;
    averageLeadTime: number;
    bookingChannels: Array<{
      channel: string;
      count: number;
      revenue: number;
      percentage: number;
    }>;
    bookingTrends: Array<{
      date: string;
      bookings: number;
      revenue: number;
    }>;
  };
}

export class GuestReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Guest demographics report data' })
  data: {
    totalGuests: number;
    newGuests: number;
    returningGuests: number;
    averageStayDuration: number;
    guestSatisfactionScore: number;
    demographics: {
      ageGroups: Array<{
        ageRange: string;
        count: number;
        percentage: number;
      }>;
      countries: Array<{
        country: string;
        count: number;
        percentage: number;
      }>;
      guestTypes: Array<{
        type: string;
        count: number;
        percentage: number;
      }>;
    };
  };
}

export class FinancialReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Financial report data' })
  data: {
    totalRevenue: number;
    totalExpenses: number;
    grossProfit: number;
    netProfit: number;
    profitMargin: number;
    revenueBreakdown: {
      roomRevenue: number;
      foodBeverageRevenue: number;
      serviceRevenue: number;
      otherRevenue: number;
    };
    expenseBreakdown: {
      operationalExpenses: number;
      staffCosts: number;
      marketingExpenses: number;
      maintenanceExpenses: number;
      otherExpenses: number;
    };
    kpis: {
      GOPPAR: number;
      TRevPAR: number;
      costPerOccupiedRoom: number;
      profitPerAvailableRoom: number;
    };
  };
}

export class HousekeepingReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Housekeeping performance report data' })
  data: {
    totalRooms: number;
    cleanedRooms: number;
    pendingRooms: number;
    maintenanceRooms: number;
    averageCleaningTime: number;
    efficiencyScore: number;
    staffPerformance: Array<{
      staffId: string;
      staffName: string;
      roomsCleaned: number;
      averageTime: number;
      qualityScore: number;
    }>;
    roomStatus: Array<{
      status: string;
      count: number;
      percentage: number;
    }>;
  };
}

export class InventoryReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Room inventory report data' })
  data: {
    totalRooms: number;
    availableRooms: number;
    occupiedRooms: number;
    outOfOrderRooms: number;
    maintenanceRooms: number;
    roomTypeBreakdown: Array<{
      roomType: string;
      total: number;
      available: number;
      occupied: number;
      occupancyRate: number;
    }>;
    availabilityTrend: Array<{
      date: string;
      availableRooms: number;
      bookedRooms: number;
    }>;
  };
}

export class StaffPerformanceReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Staff performance report data' })
  data: {
    totalStaff: number;
    activeStaff: number;
    averageProductivityScore: number;
    totalTasksCompleted: number;
    averageTaskCompletionTime: number;
    departmentPerformance: Array<{
      department: string;
      staffCount: number;
      averageScore: number;
      tasksCompleted: number;
      efficiency: number;
    }>;
    topPerformers: Array<{
      staffId: string;
      staffName: string;
      department: string;
      performanceScore: number;
      tasksCompleted: number;
    }>;
  };
}

export class CustomReportResponseDto extends ReportBaseResponseDto {
  @ApiProperty({ description: 'Custom report data' })
  data: {
    reportName: string;
    reportType: string;
    generatedAt: string;
    parameters: Record<string, any>;
    results: Record<string, any>;
    charts: Array<{
      type: string;
      title: string;
      data: any;
    }>;
    summary: Record<string, number>;
  };
}