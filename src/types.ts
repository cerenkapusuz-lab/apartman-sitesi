export type UserRole = 'admin' | 'resident' | 'security';

export interface AuthUser {
  id: number;
  apartmentNo: string | null;
  fullName: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface ManagedUser {
  id: number;
  apartmentNo: string | null;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  hasPendingReset: boolean;
  createdAt?: string;
}

export interface ParkingConfig {
  blockName: string;
  floorLabel: string;
  totalSpots: number;
  guestSpotsCount: number;
}

export interface ParkingSpot {
  id: number;
  spotCode: string;
  rowSide: 'north' | 'south';
  spotType: 'resident' | 'guest';
  status: 'empty' | 'occupied';
  updatedAt: string;
}

export interface ParkingData {
  config: ParkingConfig;
  spots: ParkingSpot[];
}

export interface VisitorRecord {
  id: number;
  apartmentNo: string;
  guestName: string;
  visitDatetime: string;
  arrivalMode: 'Yaya' | 'Araçlı';
  status: 'Bekleniyor' | 'Giriş Yaptı' | 'Çıkış Yaptı';
  createdAt?: string;
}

export interface DueRecord {
  id: number;
  residentId?: number;
  apartmentNo: string;
  residentName?: string;
  residentActive?: boolean;
  year: number;
  month: number;
  amount: number;
  status: 'Ödendi' | 'Ödenmedi';
  paidAt: string | null;
}

export interface AnnouncementItem {
  id: number;
  title: string;
  category: 'Duyuru' | 'Toplantı Kararı' | 'Acil' | 'Bakım';
  content: string;
  isPublic?: boolean;
  createdAt: string;
}

export interface PollOption {
  id: number;
  optionText: string;
  voteCount: number;
}

export interface PollItem {
  id: number;
  question: string;
  isActive: boolean;
  closesAt: string;
  createdAt: string;
  hasVoted: boolean;
  totalVotes: number;
  options: PollOption[];
}

export interface RecommendationItem {
  id: number;
  serviceType: string;
  providerName: string;
  contactInfo: string;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  authorLabel: string;
  createdAt: string;
}

export interface FinanceCategoryTotal {
  entryType: 'Gelir' | 'Gider';
  category: string;
  year: number;
  month: number;
  totalAmount: number;
}

export interface FinanceEntry {
  id: number;
  entryType: 'Gelir' | 'Gider';
  category: string;
  year: number;
  month: number;
  amount: number;
  description: string;
}

export interface FinanceData {
  summary: {
    totalIncome: number;
    totalExpense: number;
    cashBalance: number;
  };
  categories: FinanceCategoryTotal[];
  entries: FinanceEntry[];
}

export interface MaintenanceItem {
  id: number;
  apartmentNo: string;
  category: string;
  title: string;
  description: string;
  isAnonymousCommon: boolean;
  status: 'Beklemede' | 'İnceleniyor' | 'Çözüldü';
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface RulesData {
  buildingName: string;
  buildingAddress?: string;
  totalApartments?: number;
  totalBlocks?: number;
  rules: string[];
  managerContactVisible: boolean;
  managerContact: {
    displayName: string;
    contactChannel: string;
    officeHours: string;
  } | null;
}

export interface PublicOverview {
  buildingName: string;
  buildingAddress: string;
  stats: {
    totalApartments: number;
    totalParkingSpots: number;
    totalBlocks: number;
  };
  publicAnnouncements: AnnouncementItem[];
  managerContact: {
    displayName: string;
    contactChannel: string;
    officeHours: string;
  } | null;
}
