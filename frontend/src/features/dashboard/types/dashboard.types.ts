export interface DashboardOverviewStats {
  totalStudents: number;
  activeStudents: number;
  graduatedStudents: number;
  suspendedStudents: number;
  totalHalaqat: number;
  activeHalaqat: number;
  totalCapacity: number;
  totalEnrolledInHalaqat: number;
  occupancyRate: number;
  totalTeachers: number;
  availableTeachers: number;
  totalParents: number;
  totalUsers: number;
  recitationsCount?: number;
}

export interface MemorizationTierStat {
  label: string;
  count: number;
  percent: number;
  color: string;
}

export interface TopHalaqahStat {
  id: string;
  name: string;
  sheikh: string;
  level: string;
  studentsCount: number;
  capacity: number;
  occupancyRate: number;
}

export interface DashboardStatsResponse {
  overview: DashboardOverviewStats;
  memorizationTiers: MemorizationTierStat[];
  topHalaqat: TopHalaqahStat[];
}

export type NotificationType = 'ALERT' | 'ATTENDANCE' | 'FINANCE' | 'STUDENT' | 'SYSTEM';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

