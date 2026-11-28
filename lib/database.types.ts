// Generated from the Supabase schema (Supabase MCP generate_typescript_types). Regenerate after migrations.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type OrderStatus = "baru" | "diproses" | "siap" | "selesai" | "dibatalkan";
type OrderType = "dine_in" | "bawa_pulang";
type PaymentMethod = "qris" | "transfer" | "ewallet";
type PaymentStatus = "belum_bayar" | "lunas" | "gagal" | "kedaluwarsa";
type ReservationStatus = "menunggu" | "dikonfirmasi" | "selesai" | "dibatalkan";
type UserRole = "customer" | "owner";


export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" };
  public: {
    Tables: {
      categories: {
        Row: { id: string; name: string; restaurant_id: string; sort: number };
        Insert: { id?: string; name: string; restaurant_id: string; sort?: number };
        Update: { id?: string; name?: string; restaurant_id?: string; sort?: number };
        Relationships: [
          { foreignKeyName: "categories_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      menu_items: {
        Row: {
          category_id: string | null; created_at: string; description: string | null; id: string; is_available: boolean;
          name: string; photo_url: string | null; price: number; restaurant_id: string; sort: number;
        };
        Insert: {
          category_id?: string | null; created_at?: string; description?: string | null; id?: string; is_available?: boolean;
          name: string; photo_url?: string | null; price: number; restaurant_id: string; sort?: number;
        };
        Update: {
          category_id?: string | null; created_at?: string; description?: string | null; id?: string; is_available?: boolean;
          name?: string; photo_url?: string | null; price?: number; restaurant_id?: string; sort?: number;
        };
        Relationships: [
          { foreignKeyName: "menu_items_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] },
          { foreignKeyName: "menu_items_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      notifications: {
        Row: { body: string | null; created_at: string; id: string; link: string | null; read: boolean; title: string; user_id: string };
        Insert: { body?: string | null; created_at?: string; id?: string; link?: string | null; read?: boolean; title: string; user_id: string };
        Update: { body?: string | null; created_at?: string; id?: string; link?: string | null; read?: boolean; title?: string; user_id?: string };
        Relationships: [
          { foreignKeyName: "notifications_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      order_items: {
        Row: { id: string; menu_item_id: string | null; name: string; order_id: string; qty: number; subtotal: number | null; unit_price: number };
        Insert: { id?: string; menu_item_id?: string | null; name: string; order_id: string; qty: number; subtotal?: number | null; unit_price: number };
        Update: { id?: string; menu_item_id?: string | null; name?: string; order_id?: string; qty?: number; subtotal?: number | null; unit_price?: number };
        Relationships: [
          { foreignKeyName: "order_items_menu_item_id_fkey"; columns: ["menu_item_id"]; isOneToOne: false; referencedRelation: "menu_items"; referencedColumns: ["id"] },
          { foreignKeyName: "order_items_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
        ];
      };
      orders: {
        Row: {
          accepted_at: string | null; cancel_reason: string | null; cancelled_at: string | null; cancelled_by: UserRole | null; code: string;
          completed_at: string | null; created_at: string; customer_id: string | null; id: string; note: string | null; payment_attempts: number;
          pickup_at: string | null; ready_at: string | null; restaurant_id: string; status: OrderStatus; table_id: string | null; total: number; type: OrderType;
          discount: number; deposit_reservation_id: string | null;
        };
        Insert: {
          accepted_at?: string | null; cancel_reason?: string | null; cancelled_at?: string | null; cancelled_by?: UserRole | null; code: string;
          completed_at?: string | null; created_at?: string; customer_id: string; id?: string; note?: string | null; payment_attempts?: number;
          pickup_at?: string | null; ready_at?: string | null; restaurant_id: string; status?: OrderStatus; table_id?: string | null; total?: number; type: OrderType;
        };
        Update: {
          accepted_at?: string | null; cancel_reason?: string | null; cancelled_at?: string | null; cancelled_by?: UserRole | null; code?: string;
          completed_at?: string | null; created_at?: string; customer_id?: string; id?: string; note?: string | null; payment_attempts?: number;
          pickup_at?: string | null; ready_at?: string | null; restaurant_id?: string; status?: OrderStatus; table_id?: string | null; total?: number; type?: OrderType;
        };
        Relationships: [
          { foreignKeyName: "orders_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "tables"; referencedColumns: ["id"] },
        ];
      };
      payment_settings: {
        Row: {
          bank_account: string | null; bank_holder: string | null; bank_name: string | null; ewallet: boolean; ewallet_number: string | null;
          online_enabled: boolean; qris: boolean; restaurant_id: string; transfer: boolean;
        };
        Insert: {
          bank_account?: string | null; bank_holder?: string | null; bank_name?: string | null; ewallet?: boolean; ewallet_number?: string | null;
          online_enabled?: boolean; qris?: boolean; restaurant_id: string; transfer?: boolean;
        };
        Update: {
          bank_account?: string | null; bank_holder?: string | null; bank_name?: string | null; ewallet?: boolean; ewallet_number?: string | null;
          online_enabled?: boolean; qris?: boolean; restaurant_id?: string; transfer?: boolean;
        };
        Relationships: [
          { foreignKeyName: "payment_settings_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: true; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      payments: {
        Row: {
          amount: number; created_at: string; expires_at: string | null; gateway_ref: string | null; id: string; method: PaymentMethod;
          order_id: string | null; paid_at: string | null; reservation_id: string | null; subscription_restaurant_id: string | null; status: PaymentStatus;
          redirect_url: string | null; gateway_status: string | null;
        };
        Insert: {
          amount: number; created_at?: string; expires_at?: string | null; gateway_ref?: string | null; id?: string; method: PaymentMethod;
          order_id?: string | null; paid_at?: string | null; reservation_id?: string | null; subscription_restaurant_id?: string | null; status?: PaymentStatus;
          redirect_url?: string | null; gateway_status?: string | null;
        };
        Update: {
          amount?: number; created_at?: string; expires_at?: string | null; gateway_ref?: string | null; id?: string; method?: PaymentMethod;
          order_id?: string | null; paid_at?: string | null; reservation_id?: string | null; subscription_restaurant_id?: string | null; status?: PaymentStatus;
          redirect_url?: string | null; gateway_status?: string | null;
        };
        Relationships: [
          { foreignKeyName: "payments_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
          { foreignKeyName: "payments_reservation_id_fkey"; columns: ["reservation_id"]; isOneToOne: false; referencedRelation: "reservations"; referencedColumns: ["id"] },
        ];
      };
      profiles: {
        Row: { created_at: string; full_name: string | null; id: string; phone: string | null; role: UserRole; username: string | null; terms_accepted_at: string | null };
        Insert: { created_at?: string; full_name?: string | null; id: string; phone?: string | null; role?: UserRole };
        Update: { created_at?: string; full_name?: string | null; id?: string; phone?: string | null; role?: UserRole; username?: string | null; terms_accepted_at?: string | null };
        Relationships: [];
      };
      reservations: {
        Row: {
          code: string; created_at: string; customer_id: string | null; date: string; deposit: number; id: string; note: string | null;
          party_size: number; restaurant_id: string; status: ReservationStatus; table_id: string | null; time: string;
        };
        Insert: {
          code: string; created_at?: string; customer_id: string; date: string; deposit?: number; id?: string; note?: string | null;
          party_size: number; restaurant_id: string; status?: ReservationStatus; table_id?: string | null; time: string;
        };
        Update: {
          code?: string; created_at?: string; customer_id?: string; date?: string; deposit?: number; id?: string; note?: string | null;
          party_size?: number; restaurant_id?: string; status?: ReservationStatus; table_id?: string | null; time?: string;
        };
        Relationships: [
          { foreignKeyName: "reservations_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "reservations_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
          { foreignKeyName: "reservations_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "tables"; referencedColumns: ["id"] },
        ];
      };
      restaurants: {
        Row: { trial_ends_at: string | null; paid_until: string | null;
          address: string | null; created_at: string; cuisine: string | null; id: string; is_open: boolean; name: string; opening_hours: Json;
          order_prefix: string; order_seq: number; owner_id: string; photo_url: string | null; reservation_seq: number; setup_step: number; slug: string;
        };
        Insert: { trial_ends_at?: string; paid_until?: string | null;
          address?: string | null; created_at?: string; cuisine?: string | null; id?: string; is_open?: boolean; name: string; opening_hours?: Json;
          order_prefix?: string; order_seq?: number; owner_id: string; photo_url?: string | null; reservation_seq?: number; setup_step?: number; slug: string;
        };
        Update: { trial_ends_at?: string; paid_until?: string | null;
          address?: string | null; created_at?: string; cuisine?: string | null; id?: string; is_open?: boolean; name?: string; opening_hours?: Json;
          order_prefix?: string; order_seq?: number; owner_id?: string; photo_url?: string | null; reservation_seq?: number; setup_step?: number; slug?: string;
        };
        Relationships: [
          { foreignKeyName: "restaurants_owner_id_fkey"; columns: ["owner_id"]; isOneToOne: true; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      tables: {
        Row: { active: boolean; capacity: number; id: string; number: number; qr_token: string; reservable: boolean; restaurant_id: string };
        Insert: { active?: boolean; capacity: number; id?: string; number: number; qr_token?: string; reservable?: boolean; restaurant_id: string };
        Update: { active?: boolean; capacity?: number; id?: string; number?: number; qr_token?: string; reservable?: boolean; restaurant_id?: string };
        Relationships: [
          { foreignKeyName: "tables_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      become_owner: { Args: Record<PropertyKey, never>; Returns: undefined };
      start_trial: { Args: Record<PropertyKey, never>; Returns: string };
      create_order: {
        Args: { p_items: Json; p_note?: string; p_pickup_at?: string; p_restaurant_id: string; p_table_id: string | null; p_type: OrderType };
        Returns: Database["public"]["Tables"]["orders"]["Row"];
        SetofOptions: { from: "*"; to: "orders"; isOneToOne: true; isSetofReturn: false };
      };
      create_reservation: {
        Args: { p_restaurant_id: string; p_date: string; p_time: string; p_party_size: number; p_note?: string };
        Returns: Database["public"]["Tables"]["reservations"]["Row"];
        SetofOptions: { from: "*"; to: "reservations"; isOneToOne: true; isSetofReturn: false };
      };
      reservation_full_slots: { Args: { p_restaurant_id: string; p_date: string; p_party_size: number }; Returns: string[] };
      current_role_is_owner: { Args: never; Returns: boolean };
      is_restaurant_owner: { Args: { rid: string }; Returns: boolean };
    };
    Enums: {
      order_status: OrderStatus;
      order_type: OrderType;
      payment_method: PaymentMethod;
      payment_status: PaymentStatus;
      reservation_status: ReservationStatus;
      user_role: UserRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];
