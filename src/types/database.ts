// Mirrors supabase/all.sql. Keep in sync when the schema changes.
//
// Row/Insert/Update shapes below must be `type` aliases, not `interface` —
// interfaces don't structurally satisfy the `Record<string, unknown>` index
// signature that supabase-js's GenericTable constraint requires, which
// silently collapses every query result to `never` instead of erroring.

export type SpotType = "parking" | "charger" | "both";
export type VehicleType = "2W" | "4W";
export type ConnectorType =
  | "CCS2"
  | "Type 2"
  | "Bharat AC-001"
  | "15A socket"
  | "CHAdeMO";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export type ProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_host: boolean;
  is_driver: boolean;
  is_admin: boolean;
  onboarded: boolean;
  post_booking_feedback_seen: boolean;
  default_vehicle_type: VehicleType | null;
  default_connector_type: ConnectorType | null;
  default_vehicle_model: string | null;
  monthly_earnings_goal: number | null;
  created_at: string;
};

export type PublicProfileRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  is_host: boolean;
  created_at: string;
};

export type SpotRow = {
  id: string;
  host_id: string;
  title: string;
  description: string | null;
  spot_type: SpotType;
  address: string;
  locality: string | null;
  city: string;
  lat: number;
  lng: number;
  connector_types: ConnectorType[];
  power_kw: number | null;
  vehicle_types: VehicleType[];
  price_per_hour: number;
  photos: string[];
  amenities: string[];
  rules: string | null;
  covered: boolean | null;
  slots: number | null;
  size_notes: string | null;
  arrival_notes: string | null;
  is_active: boolean;
  is_demo: boolean;
  avg_rating: number;
  review_count: number;
  created_at: string;
};

export type AvailabilityRow = {
  id: string;
  spot_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export type BookingRow = {
  id: string;
  spot_id: string;
  driver_id: string;
  start_at: string;
  end_at: string;
  hours: number;
  subtotal: number;
  platform_fee: number;
  total: number;
  host_payout: number;
  status: BookingStatus;
  vehicle_type: VehicleType | null;
  connector_type: ConnectorType | null;
  arrived_at: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_refund_id: string | null;
  created_at: string;
};

export type ReviewRow = {
  id: string;
  booking_id: string;
  spot_id: string;
  driver_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
};

export type FeedbackCategory = "bug" | "idea" | "love_it" | "other";

export type FeedbackRow = {
  id: string;
  user_id: string | null;
  message: string;
  page: string | null;
  rating: number | null;
  category: FeedbackCategory | null;
  email: string | null;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

type Rel<
  Name extends string,
  Column extends string,
  Referenced extends string,
  OneToOne extends boolean = false,
> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: OneToOne;
  referencedRelation: Referenced;
  referencedColumns: ["id"];
};

type TableDef<Row, Insert, Rel extends { referencedRelation: string }[] = [], Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Rel;
};

export type Database = {
  public: {
    Tables: {
      profiles: TableDef<
        ProfileRow,
        Pick<ProfileRow, "id"> & Partial<Omit<ProfileRow, "id">>
      >;
      spots: TableDef<
        SpotRow,
        Omit<
          SpotRow,
          "id" | "created_at" | "avg_rating" | "review_count" | "is_active" | "is_demo" | "arrival_notes"
        > &
          Partial<Pick<SpotRow, "is_active" | "is_demo" | "arrival_notes">>,
        [Rel<"spots_host_id_fkey", "host_id", "profiles">]
      >;
      availability: TableDef<
        AvailabilityRow,
        Omit<AvailabilityRow, "id">,
        [Rel<"availability_spot_id_fkey", "spot_id", "spots">]
      >;
      bookings: TableDef<
        BookingRow,
        Omit<
          BookingRow,
          "id" | "created_at" | "status" | "vehicle_type" | "connector_type" | "razorpay_refund_id" | "arrived_at"
        > &
          Partial<Pick<BookingRow, "status" | "vehicle_type" | "connector_type" | "razorpay_refund_id" | "arrived_at">>,
        [
          Rel<"bookings_spot_id_fkey", "spot_id", "spots">,
          Rel<"bookings_driver_id_fkey", "driver_id", "profiles">,
        ]
      >;
      reviews: TableDef<
        ReviewRow,
        Omit<ReviewRow, "id" | "created_at">,
        [
          Rel<"reviews_booking_id_fkey", "booking_id", "bookings", true>,
          Rel<"reviews_spot_id_fkey", "spot_id", "spots">,
          Rel<"reviews_driver_id_fkey", "driver_id", "profiles">,
        ]
      >;
      feedback: TableDef<
        FeedbackRow,
        Omit<FeedbackRow, "id" | "created_at">,
        [Rel<"feedback_user_id_fkey", "user_id", "profiles">]
      >;
      notifications: TableDef<
        NotificationRow,
        Omit<NotificationRow, "id" | "created_at" | "read"> & Partial<Pick<NotificationRow, "read">>,
        [Rel<"notifications_user_id_fkey", "user_id", "profiles">]
      >;
    };
    Views: {
      public_profiles: {
        Row: PublicProfileRow;
        Relationships: [];
      };
    };
    Functions: {
      expire_pending_bookings: { Args: Record<string, never>; Returns: void };
      complete_past_bookings: { Args: Record<string, never>; Returns: void };
      check_rate_limit: {
        Args: { p_key: string; p_window_seconds: number; p_limit: number };
        Returns: boolean;
      };
      admin_booking_totals: {
        Args: Record<string, never>;
        Returns: { total_revenue: number; platform_fees_earned: number }[];
      };
    };
  };
};
