export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          address: string | null
          client_id: string
          client_latitude: number | null
          client_location_updated_at: string | null
          client_longitude: number | null
          created_at: string
          description: string
          id: string
          latitude: number | null
          longitude: number | null
          price: number | null
          provider_id: string | null
          provider_latitude: number | null
          provider_location_updated_at: string | null
          provider_longitude: number | null
          rating: number | null
          review: string | null
          scheduled_date: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        Insert: {
          address?: string | null
          client_id: string
          client_latitude?: number | null
          client_location_updated_at?: string | null
          client_longitude?: number | null
          created_at?: string
          description: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          price?: number | null
          provider_id?: string | null
          provider_latitude?: number | null
          provider_location_updated_at?: string | null
          provider_longitude?: number | null
          rating?: number | null
          review?: string | null
          scheduled_date?: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          client_id?: string
          client_latitude?: number | null
          client_location_updated_at?: string | null
          client_longitude?: number | null
          created_at?: string
          description?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          price?: number | null
          provider_id?: string | null
          provider_latitude?: number | null
          provider_location_updated_at?: string | null
          provider_longitude?: number | null
          rating?: number | null
          review?: string | null
          scheduled_date?: string | null
          service_type?: Database["public"]["Enums"]["service_type"]
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: []
      }
      kyc_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          id: string
          id_back_url: string
          id_front_url: string
          profile_picture_url: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["kyc_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          id_back_url: string
          id_front_url: string
          profile_picture_url: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["kyc_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          id_back_url?: string
          id_front_url?: string
          profile_picture_url?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["kyc_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          booking_id: string
          content: string
          created_at: string
          id: string
          message_type: string
          sender_id: string
        }
        Insert: {
          booking_id: string
          content: string
          created_at?: string
          id?: string
          message_type?: string
          sender_id: string
        }
        Update: {
          booking_id?: string
          content?: string
          created_at?: string
          id?: string
          message_type?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      price_offers: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          message: string | null
          offered_price: number
          provider_id: string
          status: string
          updated_at: string
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          message?: string | null
          offered_price: number
          provider_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          message?: string | null
          offered_price?: number
          provider_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_offers_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      service_providers: {
        Row: {
          address: string | null
          bio: string | null
          city: string | null
          cnic_number: string | null
          created_at: string
          date_of_birth: string | null
          experience_years: number | null
          hourly_rate: number | null
          id: string
          is_online: boolean | null
          is_verified: boolean | null
          kyc_status: Database["public"]["Enums"]["kyc_status"] | null
          latitude: number | null
          longitude: number | null
          rating: number | null
          service_type: Database["public"]["Enums"]["service_type"]
          total_jobs: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          bio?: string | null
          city?: string | null
          cnic_number?: string | null
          created_at?: string
          date_of_birth?: string | null
          experience_years?: number | null
          hourly_rate?: number | null
          id?: string
          is_online?: boolean | null
          is_verified?: boolean | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          latitude?: number | null
          longitude?: number | null
          rating?: number | null
          service_type: Database["public"]["Enums"]["service_type"]
          total_jobs?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          bio?: string | null
          city?: string | null
          cnic_number?: string | null
          created_at?: string
          date_of_birth?: string | null
          experience_years?: number | null
          hourly_rate?: number | null
          id?: string
          is_online?: boolean | null
          is_verified?: boolean | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          latitude?: number | null
          longitude?: number | null
          rating?: number | null
          service_type?: Database["public"]["Enums"]["service_type"]
          total_jobs?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      voice_calls: {
        Row: {
          booking_id: string
          caller_id: string
          created_at: string
          ended_at: string | null
          id: string
          receiver_id: string
          started_at: string | null
          status: string
        }
        Insert: {
          booking_id: string
          caller_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          receiver_id: string
          started_at?: string | null
          status?: string
        }
        Update: {
          booking_id?: string
          caller_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          receiver_id?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_calls_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_offer: {
        Args: { _client_user_id: string; _offer_id: string }
        Returns: boolean
      }
      cancel_booking: {
        Args: { _booking_id: string; _user_id: string }
        Returns: boolean
      }
      complete_booking: {
        Args: { _booking_id: string; _provider_user_id: string }
        Returns: boolean
      }
      get_client_info_for_pending_booking: {
        Args: { _booking_id: string; _provider_user_id: string }
        Returns: {
          address: string
          full_name: string
          phone: string
        }[]
      }
      get_masked_booking_location: {
        Args: { _booking_id: string; _user_id: string }
        Returns: {
          client_lat: number
          client_lng: number
          provider_lat: number
          provider_lng: number
        }[]
      }
      get_pending_bookings_for_provider: {
        Args: { _service_type: string }
        Returns: {
          client_id: string
          created_at: string
          description: string
          id: string
          price: number
          provider_id: string
          scheduled_date: string
          service_type: string
          status: string
          updated_at: string
        }[]
      }
      get_profile_for_user: {
        Args: { _target_user_id: string }
        Returns: {
          avatar_url: string
          created_at: string
          full_name: string
          id: string
          phone: string
          role: string
          updated_at: string
          user_id: string
        }[]
      }
      get_profile_secure: {
        Args: { _user_id: string }
        Returns: {
          avatar_url: string
          created_at: string
          full_name: string
          id: string
          phone: string
          role: string
          updated_at: string
          user_id: string
        }[]
      }
      get_provider_info_for_offer: {
        Args: { _provider_user_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          profile_picture_url: string
          rating: number
          total_jobs: number
        }[]
      }
      get_public_providers: {
        Args: { _service_type?: string }
        Returns: {
          bio: string
          city: string
          experience_years: number
          hourly_rate: number
          id: string
          is_online: boolean
          is_verified: boolean
          rating: number
          service_type: string
          total_jobs: number
          user_id: string
        }[]
      }
      get_service_provider_secure: {
        Args: { _provider_user_id: string }
        Returns: {
          address: string
          bio: string
          city: string
          cnic_number: string
          created_at: string
          date_of_birth: string
          experience_years: number
          hourly_rate: number
          id: string
          is_online: boolean
          is_verified: boolean
          kyc_status: string
          latitude: number
          longitude: number
          rating: number
          service_type: string
          total_jobs: number
          updated_at: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_connected_through_booking: {
        Args: { _profile_user_id: string; _viewer_id: string }
        Returns: boolean
      }
      is_connected_to_provider: {
        Args: { _provider_user_id: string; _user_id: string }
        Returns: boolean
      }
      reject_booking: {
        Args: { _booking_id: string; _provider_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      booking_status:
        | "pending"
        | "confirmed"
        | "on_the_way"
        | "completed"
        | "cancelled"
      kyc_status: "pending" | "approved" | "declined"
      service_type:
        | "plumber"
        | "electrician"
        | "carpenter"
        | "painter"
        | "hvac"
        | "handyman"
      user_role: "client" | "provider"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      booking_status: [
        "pending",
        "confirmed",
        "on_the_way",
        "completed",
        "cancelled",
      ],
      kyc_status: ["pending", "approved", "declined"],
      service_type: [
        "plumber",
        "electrician",
        "carpenter",
        "painter",
        "hvac",
        "handyman",
      ],
      user_role: ["client", "provider"],
    },
  },
} as const
