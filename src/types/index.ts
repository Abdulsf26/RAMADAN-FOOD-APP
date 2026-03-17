// Types for SSN/SNU Muslims Ramadan Food Management System

export type UserRole = 'student' | 'admin';

export interface Student {
  id: string;
  student_id: string;
  name: string;
  email?: string;
  phone: string;
  dob?: string;
  gender: 'male' | 'female' | 'other';
  course: string;
  department: string;
  year: number;
  college: 'SSN' | 'SNU';
  hostel: string;
  profile_pic?: string;
  password: string;
  is_first_login: boolean;
  created_at: string;
  updated_at: string;
}

export interface Admin {
  id: string;
  username: string;
  password: string;
  name: string;
  is_first_login?: boolean;
  created_at: string;
}

export interface FoodOrder {
  id: string;
  student_id: string;
  order_date: string;
  box_count: number;
  status: 'ordered' | 'delivered' | 'distributing' | 'pending' | 'late' | 'collected' | 'on-the-way';
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  student_id: string;
  period_start: string;
  period_end: string;
  total_boxes: number;
  box_amount: number;
  base_fee: number;
  adjustment: number;
  total_amount: number;
  paid_amount: number;
  status: 'pending' | 'paid' | 'rejected';
  screenshot_url?: string;
  remarks?: string;
  admin_remarks?: string;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementReaction {
  id: string;
  announcement_id: string;
  student_id: string;
  reaction: string;
  created_at: string;
}

export interface Feedback {
  id: string;
  student_id: string;
  subject: string;
  description: string;
  remedy?: string;
  reply?: string;
  status: 'open' | 'replied' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_role: UserRole;
  sender_name?: string;
  message: string;
  created_at: string;
  is_deleted: boolean;
}

export interface Volunteer {
  id: string;
  name: string;
  whatsapp: string;
  phone: string;
  role: string;
  created_at: string;
}

export interface SystemSettings {
  id: string;
  fajr_time: string;
  dhuhr_time: string;
  asr_time: string;
  maghrib_time: string;
  isha_time: string;
  sahar_time: string;
  iftar_time: string;
  jummah_time: string;
  jummah_venue: string;
  food_distribution_venue: string;
  order_lock_time: string;
  order_open_time: string;
  box_price: number;
  base_fee: number;
  ramadan_start: string;
  ramadan_end: string;
  is_chat_locked: boolean;
  are_orders_locked: boolean;
  broadcast_message?: string;
  payment_qr_url?: string;
  payment_name?: string;
  food_status: 'ordered' | 'on-the-way' | 'late' | 'delivered';
  is_food_status_active: boolean;
  custom_fields: Record<string, any>;
  updated_at: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalOrdersTomorrow: number;
  optedStudents: number;
  notOptedStudents: number;
  paidStudents: number;
  unpaidStudents: number;
  totalBoxesTomorrow: number;
  totalRevenue: number;
  lastBillSummary?: {
    period: string;
    paidCount: number;
    unpaidCount: number;
  };
}

export interface StudentWithOrders extends Student {
  orders: FoodOrder[];
  payments: Payment[];
  totalBoxes: number;
  totalDue: number;
}

export interface DateBoxCount {
  date: string;
  boxCount: number;
  studentCount: number;
}
