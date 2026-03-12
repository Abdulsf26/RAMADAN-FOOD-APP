// Simplified database types for SSN/SNU Muslims App
// Using 'any' for flexibility with Supabase responses

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Table row types
export interface StudentRow {
  id: string;
  student_id: string;
  name: string;
  email: string | null;
  phone: string;
  dob: string | null;
  gender: 'male' | 'female' | 'other';
  course: string;
  department: string;
  year: number;
  college: 'SSN' | 'SNU';
  hostel: string;
  profile_pic: string | null;
  password: string;
  is_first_login: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminRow {
  id: string;
  username: string;
  password: string;
  name: string;
  created_at: string;
}

export interface FoodOrderRow {
  id: string;
  student_id: string;
  order_date: string;
  box_count: number;
  status: 'ordered' | 'delivered' | 'distributing' | 'pending' | 'late' | 'collected';
  created_at: string;
  updated_at: string;
}

export interface PaymentRow {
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
  screenshot_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementReactionRow {
  id: string;
  announcement_id: string;
  student_id: string;
  reaction: string;
  created_at: string;
}

export interface FeedbackRow {
  id: string;
  student_id: string;
  subject: string;
  description: string;
  remedy: string | null;
  reply: string | null;
  status: 'open' | 'replied' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: string;
  sender_id: string;
  sender_role: 'student' | 'admin';
  message: string;
  created_at: string;
  is_deleted: boolean;
}

export interface VolunteerRow {
  id: string;
  name: string;
  whatsapp: string;
  phone: string;
  role: string;
  created_at: string;
}

export interface SystemSettingsRow {
  id: string;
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
  custom_fields: Json;
  updated_at: string;
}

// Database interface for Supabase client
export interface Database {
  public: {
    Tables: {
      students: {
        Row: StudentRow;
        Insert: Omit<StudentRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<StudentRow>;
      };
      admins: {
        Row: AdminRow;
        Insert: Omit<AdminRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<AdminRow>;
      };
      food_orders: {
        Row: FoodOrderRow;
        Insert: Omit<FoodOrderRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<FoodOrderRow>;
      };
      payments: {
        Row: PaymentRow;
        Insert: Omit<PaymentRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<PaymentRow>;
      };
      announcements: {
        Row: AnnouncementRow;
        Insert: Omit<AnnouncementRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<AnnouncementRow>;
      };
      announcement_reactions: {
        Row: AnnouncementReactionRow;
        Insert: Omit<AnnouncementReactionRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<AnnouncementReactionRow>;
      };
      feedbacks: {
        Row: FeedbackRow;
        Insert: Omit<FeedbackRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<FeedbackRow>;
      };
      chat_messages: {
        Row: ChatMessageRow;
        Insert: Omit<ChatMessageRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<ChatMessageRow>;
      };
      volunteers: {
        Row: VolunteerRow;
        Insert: Omit<VolunteerRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<VolunteerRow>;
      };
      system_settings: {
        Row: SystemSettingsRow;
        Insert: Omit<SystemSettingsRow, 'id' | 'updated_at'> & { id?: string; updated_at?: string };
        Update: Partial<SystemSettingsRow>;
      };
    };
  };
}
