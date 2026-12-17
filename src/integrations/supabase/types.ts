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
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      applications: {
        Row: {
          confirmed_at: string | null
          cover_letter: string | null
          created_at: string | null
          data_source: string | null
          id: string
          is_seed_data: boolean
          job_id: string
          notified_event: string | null
          professional_id: string
          referral_source: string | null
          status: Database["public"]["Enums"]["application_status"] | null
          status_reason: string | null
          updated_at: string | null
        }
        Insert: {
          confirmed_at?: string | null
          cover_letter?: string | null
          created_at?: string | null
          data_source?: string | null
          id?: string
          is_seed_data?: boolean
          job_id: string
          notified_event?: string | null
          professional_id: string
          referral_source?: string | null
          status?: Database["public"]["Enums"]["application_status"] | null
          status_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          confirmed_at?: string | null
          cover_letter?: string | null
          created_at?: string | null
          data_source?: string | null
          id?: string
          is_seed_data?: boolean
          job_id?: string
          notified_event?: string | null
          professional_id?: string
          referral_source?: string | null
          status?: Database["public"]["Enums"]["application_status"] | null
          status_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author: string
          content: string
          created_at: string
          id: string
          slug: string
          status: Database["public"]["Enums"]["blog_post_status"]
          title: string
          updated_at: string
        }
        Insert: {
          author?: string
          content?: string
          created_at?: string
          id?: string
          slug: string
          status?: Database["public"]["Enums"]["blog_post_status"]
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          content?: string
          created_at?: string
          id?: string
          slug?: string
          status?: Database["public"]["Enums"]["blog_post_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      hospital_follows: {
        Row: {
          created_at: string
          hospital_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          hospital_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hospital_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_follows_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospital_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_profiles: {
        Row: {
          address: string | null
          address_verified: boolean
          avg_payment_days: number | null
          avg_response_hours: number | null
          awards: string[]
          bed_count: number | null
          certifications: string[]
          city: string | null
          cover_image_url: string | null
          created_at: string | null
          data_source: string | null
          departments: string[]
          description: string | null
          emergency_available: boolean
          established_year: number | null
          follower_count: number
          gst_verified: boolean
          hospital_name: string
          hospital_type: Database["public"]["Enums"]["hospital_type"]
          id: string
          is_seed_data: boolean
          is_verified: boolean
          latitude: number | null
          license_verified: boolean
          logo_url: string | null
          longitude: number | null
          mission: string | null
          nabh_accredited: boolean
          phone: string | null
          slug: string | null
          specialties: string[]
          state: string | null
          updated_at: string | null
          user_id: string
          verified_at: string | null
          website: string | null
          years_in_operation: number | null
        }
        Insert: {
          address?: string | null
          address_verified?: boolean
          avg_payment_days?: number | null
          avg_response_hours?: number | null
          awards?: string[]
          bed_count?: number | null
          certifications?: string[]
          city?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          data_source?: string | null
          departments?: string[]
          description?: string | null
          emergency_available?: boolean
          established_year?: number | null
          follower_count?: number
          gst_verified?: boolean
          hospital_name: string
          hospital_type?: Database["public"]["Enums"]["hospital_type"]
          id?: string
          is_seed_data?: boolean
          is_verified?: boolean
          latitude?: number | null
          license_verified?: boolean
          logo_url?: string | null
          longitude?: number | null
          mission?: string | null
          nabh_accredited?: boolean
          phone?: string | null
          slug?: string | null
          specialties?: string[]
          state?: string | null
          updated_at?: string | null
          user_id: string
          verified_at?: string | null
          website?: string | null
          years_in_operation?: number | null
        }
        Update: {
          address?: string | null
          address_verified?: boolean
          avg_payment_days?: number | null
          avg_response_hours?: number | null
          awards?: string[]
          bed_count?: number | null
          certifications?: string[]
          city?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          data_source?: string | null
          departments?: string[]
          description?: string | null
          emergency_available?: boolean
          established_year?: number | null
          follower_count?: number
          gst_verified?: boolean
          hospital_name?: string
          hospital_type?: Database["public"]["Enums"]["hospital_type"]
          id?: string
          is_seed_data?: boolean
          is_verified?: boolean
          latitude?: number | null
          license_verified?: boolean
          logo_url?: string | null
          longitude?: number | null
          mission?: string | null
          nabh_accredited?: boolean
          phone?: string | null
          slug?: string | null
          specialties?: string[]
          state?: string | null
          updated_at?: string | null
          user_id?: string
          verified_at?: string | null
          website?: string | null
          years_in_operation?: number | null
        }
        Relationships: []
      }
      hospital_reviews: {
        Row: {
          created_at: string
          data_source: string | null
          environment_rating: number | null
          hospital_id: string
          id: string
          is_seed_data: boolean
          management_rating: number | null
          payment_rating: number | null
          professional_role: string | null
          rating: number
          review_text: string
          role_title: string
          shift_completed_date: string | null
          shift_organization_rating: number | null
          specialty: string | null
          would_work_again: boolean | null
        }
        Insert: {
          created_at?: string
          data_source?: string | null
          environment_rating?: number | null
          hospital_id: string
          id?: string
          is_seed_data?: boolean
          management_rating?: number | null
          payment_rating?: number | null
          professional_role?: string | null
          rating: number
          review_text: string
          role_title: string
          shift_completed_date?: string | null
          shift_organization_rating?: number | null
          specialty?: string | null
          would_work_again?: boolean | null
        }
        Update: {
          created_at?: string
          data_source?: string | null
          environment_rating?: number | null
          hospital_id?: string
          id?: string
          is_seed_data?: boolean
          management_rating?: number | null
          payment_rating?: number | null
          professional_role?: string | null
          rating?: number
          review_text?: string
          role_title?: string
          shift_completed_date?: string | null
          shift_organization_rating?: number | null
          specialty?: string | null
          would_work_again?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "hospital_reviews_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospital_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_posts: {
        Row: {
          compensation: number | null
          created_at: string | null
          data_source: string | null
          department: string
          description: string
          filled_at: string | null
          hospital_id: string
          id: string
          is_seed_data: boolean
          required_specialization: string
          shift_date: string
          shift_end_time: string
          shift_start_time: string
          slug: string | null
          specialty: string | null
          status: Database["public"]["Enums"]["job_status"] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          compensation?: number | null
          created_at?: string | null
          data_source?: string | null
          department: string
          description: string
          filled_at?: string | null
          hospital_id: string
          id?: string
          is_seed_data?: boolean
          required_specialization: string
          shift_date: string
          shift_end_time: string
          shift_start_time: string
          slug?: string | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["job_status"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          compensation?: number | null
          created_at?: string | null
          data_source?: string | null
          department?: string
          description?: string
          filled_at?: string | null
          hospital_id?: string
          id?: string
          is_seed_data?: boolean
          required_specialization?: string
          shift_date?: string
          shift_end_time?: string
          shift_start_time?: string
          slug?: string | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["job_status"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_posts_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospital_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_delivery_log: {
        Row: {
          application_id: string | null
          created_at: string
          error_message: string | null
          id: string
          notification_type: string
          recipient: string | null
          status: string
        }
        Insert: {
          application_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          notification_type: string
          recipient?: string | null
          status: string
        }
        Update: {
          application_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          notification_type?: string
          recipient?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_delivery_log_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_profiles: {
        Row: {
          available: boolean | null
          bio: string | null
          created_at: string | null
          data_source: string | null
          experience_years: number | null
          id: string
          is_seed_data: boolean
          license_number: string | null
          qualifications: string | null
          specialization: string
          updated_at: string | null
          user_id: string
          verification_document_url: string | null
          verification_notes: string | null
          verification_reviewed_at: string | null
          verification_reviewed_by: string | null
          verification_status: string
          verification_submitted_at: string | null
        }
        Insert: {
          available?: boolean | null
          bio?: string | null
          created_at?: string | null
          data_source?: string | null
          experience_years?: number | null
          id?: string
          is_seed_data?: boolean
          license_number?: string | null
          qualifications?: string | null
          specialization: string
          updated_at?: string | null
          user_id: string
          verification_document_url?: string | null
          verification_notes?: string | null
          verification_reviewed_at?: string | null
          verification_reviewed_by?: string | null
          verification_status?: string
          verification_submitted_at?: string | null
        }
        Update: {
          available?: boolean | null
          bio?: string | null
          created_at?: string | null
          data_source?: string | null
          experience_years?: number | null
          id?: string
          is_seed_data?: boolean
          license_number?: string | null
          qualifications?: string | null
          specialization?: string
          updated_at?: string | null
          user_id?: string
          verification_document_url?: string | null
          verification_notes?: string | null
          verification_reviewed_at?: string | null
          verification_reviewed_by?: string | null
          verification_status?: string
          verification_submitted_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          data_source: string | null
          email: string | null
          full_name: string
          id: string
          is_seed_data: boolean
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          data_source?: string | null
          email?: string | null
          full_name: string
          id: string
          is_seed_data?: boolean
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_source?: string | null
          email?: string | null
          full_name?: string
          id?: string
          is_seed_data?: boolean
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      saved_jobs: {
        Row: {
          created_at: string
          id: string
          job_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waitlist: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          device_type: string | null
          email: string
          id: string
          ip_address: string | null
          language: string | null
          latitude: number | null
          longitude: number | null
          referrer: string | null
          screen_height: number | null
          screen_width: number | null
          timezone: string | null
          user_agent: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          device_type?: string | null
          email: string
          id?: string
          ip_address?: string | null
          language?: string | null
          latitude?: number | null
          longitude?: number | null
          referrer?: string | null
          screen_height?: number | null
          screen_width?: number | null
          timezone?: string | null
          user_agent?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          device_type?: string | null
          email?: string
          id?: string
          ip_address?: string | null
          language?: string | null
          latitude?: number | null
          longitude?: number | null
          referrer?: string | null
          screen_height?: number | null
          screen_width?: number | null
          timezone?: string | null
          user_agent?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_hospital_slug: {
        Args: { hospital_id: string; name: string }
        Returns: string
      }
      generate_job_slug: {
        Args: { city: string; job_id: string; job_title: string }
        Returns: string
      }
      get_hospital_public_profile: { Args: { p_slug: string }; Returns: Json }
      get_nearby_discovery: { Args: never; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hospital_received_application: {
        Args: { _hospital_user: string; _professional_profile: string }
        Returns: boolean
      }
      get_booking_contact: {
        Args: { p_application_id: string }
        Returns: {
          address: string
          email: string
          hospital_name: string
          phone: string
        }[]
      }
      list_pending_verifications: {
        Args: never
        Returns: {
          experience_years: number
          full_name: string
          license_number: string
          profile_id: string
          specialization: string
          user_id: string
          verification_document_url: string
          verification_submitted_at: string
        }[]
      }
      set_shift_status: {
        Args: { p_job_id: string; p_status: string }
        Returns: undefined
      }
      transition_application: {
        Args: { p_action: string; p_application_id: string }
        Returns: Database["public"]["Tables"]["applications"]["Row"]
      }
      reset_account_type: { Args: never; Returns: undefined }
      review_professional_verification: {
        Args: { p_approve: boolean; p_notes?: string; p_profile_id: string }
        Returns: {
          available: boolean | null
          bio: string | null
          created_at: string | null
          data_source: string | null
          experience_years: number | null
          id: string
          is_seed_data: boolean
          license_number: string | null
          qualifications: string | null
          specialization: string
          updated_at: string | null
          user_id: string
          verification_document_url: string | null
          verification_notes: string | null
          verification_reviewed_at: string | null
          verification_reviewed_by: string | null
          verification_status: string
          verification_submitted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "professional_profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "hospital" | "professional" | "admin"
      application_status: "pending" | "accepted" | "rejected" | "withdrawn"
      blog_post_status: "draft" | "published"
      hospital_type:
        | "hospital"
        | "clinic"
        | "diagnostic_centre"
        | "wellness_centre"
        | "multi_speciality_hospital"
        | "corporate_hospital"
        | "teaching_hospital"
      job_status: "open" | "filled" | "closed"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["hospital", "professional", "admin"],
      application_status: ["pending", "accepted", "rejected", "withdrawn"],
      blog_post_status: ["draft", "published"],
      hospital_type: [
        "hospital",
        "clinic",
        "diagnostic_centre",
        "wellness_centre",
        "multi_speciality_hospital",
        "corporate_hospital",
        "teaching_hospital",
      ],
      job_status: ["open", "filled", "closed"],
    },
  },
} as const
