export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          business_id: string | null;
          changes: Json | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          business_id?: string | null;
          changes?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: never;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          business_id?: string | null;
          changes?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: never;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      availability_exceptions: {
        Row: {
          business_id: string;
          created_at: string;
          created_by: string | null;
          ends_at: string;
          id: string;
          listing_id: string | null;
          reason: string | null;
          scope: Database["public"]["Enums"]["exception_scope"];
          staff_id: string | null;
          starts_at: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          id?: string;
          listing_id?: string | null;
          reason?: string | null;
          scope: Database["public"]["Enums"]["exception_scope"];
          staff_id?: string | null;
          starts_at: string;
        };
        Update: {
          business_id?: string;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          id?: string;
          listing_id?: string | null;
          reason?: string | null;
          scope?: Database["public"]["Enums"]["exception_scope"];
          staff_id?: string | null;
          starts_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "availability_exceptions_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "availability_exceptions_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "availability_exceptions_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      availability_rules: {
        Row: {
          business_id: string;
          capacity: number;
          created_at: string;
          id: string;
          is_active: boolean;
          listing_id: string;
          staff_id: string | null;
          start_time: string;
          updated_at: string;
          valid_from: string;
          valid_until: string | null;
          weekdays: number[];
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          capacity: number;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          listing_id: string;
          staff_id?: string | null;
          start_time: string;
          updated_at?: string;
          valid_from?: string;
          valid_until?: string | null;
          weekdays: number[];
        };
        Update: {
          business_id?: string;
          capacity?: number;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          listing_id?: string;
          staff_id?: string | null;
          start_time?: string;
          updated_at?: string;
          valid_from?: string;
          valid_until?: string | null;
          weekdays?: number[];
        };
        Relationships: [
          {
            foreignKeyName: "availability_rules_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "availability_rules_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      badge_tags: {
        Row: {
          badge_id: string;
          tag_id: string;
          weight: number;
        };
        ComputedFields: never;
        Insert: {
          badge_id: string;
          tag_id: string;
          weight?: number;
        };
        Update: {
          badge_id?: string;
          tag_id?: string;
          weight?: number;
        };
        Relationships: [
          {
            foreignKeyName: "badge_tags_badge_id_fkey";
            columns: ["badge_id"];
            isOneToOne: false;
            referencedRelation: "badges";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "badge_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      badges: {
        Row: {
          code: string;
          description: string | null;
          icon: string | null;
          id: string;
          is_active: boolean;
          kind: Database["public"]["Enums"]["badge_kind"];
          name: string;
          primary_trait: string | null;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          description?: string | null;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          kind?: Database["public"]["Enums"]["badge_kind"];
          name: string;
          primary_trait?: string | null;
          sort_order?: number;
        };
        Update: {
          code?: string;
          description?: string | null;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          kind?: Database["public"]["Enums"]["badge_kind"];
          name?: string;
          primary_trait?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      booking_events: {
        Row: {
          actor_id: string | null;
          booking_id: string;
          business_id: string;
          created_at: string;
          from_status: Database["public"]["Enums"]["booking_status"] | null;
          id: number;
          note: string | null;
          to_status: Database["public"]["Enums"]["booking_status"];
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          booking_id: string;
          business_id: string;
          created_at?: string;
          from_status?: Database["public"]["Enums"]["booking_status"] | null;
          id?: never;
          note?: string | null;
          to_status: Database["public"]["Enums"]["booking_status"];
        };
        Update: {
          actor_id?: string | null;
          booking_id?: string;
          business_id?: string;
          created_at?: string;
          from_status?: Database["public"]["Enums"]["booking_status"] | null;
          id?: never;
          note?: string | null;
          to_status?: Database["public"]["Enums"]["booking_status"];
        };
        Relationships: [
          {
            foreignKeyName: "booking_events_business_id_booking_id_fkey";
            columns: ["business_id", "booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      booking_items: {
        Row: {
          booking_id: string;
          business_id: string;
          id: string;
          name: string;
          option_id: string | null;
          quantity: number;
          total_amount: number;
          unit_amount: number;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          business_id: string;
          id?: string;
          name: string;
          option_id?: string | null;
          quantity: number;
          total_amount: number;
          unit_amount: number;
        };
        Update: {
          booking_id?: string;
          business_id?: string;
          id?: string;
          name?: string;
          option_id?: string | null;
          quantity?: number;
          total_amount?: number;
          unit_amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: "booking_items_business_id_booking_id_fkey";
            columns: ["business_id", "booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "booking_items_business_id_option_id_fkey";
            columns: ["business_id", "option_id"];
            isOneToOne: false;
            referencedRelation: "listing_options";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      bookings: {
        Row: {
          business_id: string;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          code: string;
          completed_at: string | null;
          confirmed_at: string | null;
          consumer_id: string;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          coupon_id: string | null;
          created_at: string;
          currency: string;
          discount_amount: number;
          during: unknown;
          ends_at: string;
          external_ref: string | null;
          fee_amount: number;
          group_id: string | null;
          guest_count: number;
          id: string;
          idempotency_key: string | null;
          is_private: boolean;
          listing_id: string;
          location_id: string | null;
          membership_id: string | null;
          notes: string | null;
          offer_discount_amount: number;
          offer_label: string | null;
          payer_mode: string | null;
          payment_status: Database["public"]["Enums"]["booking_payment_status"];
          slot_id: string | null;
          source: Database["public"]["Enums"]["booking_source"];
          staff_id: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
          subtotal_amount: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
          visit_address: string | null;
          visit_area: string | null;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          code?: string;
          completed_at?: string | null;
          confirmed_at?: string | null;
          consumer_id: string;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          coupon_id?: string | null;
          created_at?: string;
          currency?: string;
          discount_amount?: number;
          during?: never;
          ends_at: string;
          external_ref?: string | null;
          fee_amount?: number;
          group_id?: string | null;
          guest_count?: number;
          id?: string;
          idempotency_key?: string | null;
          is_private?: boolean;
          listing_id: string;
          location_id?: string | null;
          membership_id?: string | null;
          notes?: string | null;
          offer_discount_amount?: number;
          offer_label?: string | null;
          payer_mode?: string | null;
          payment_status?: Database["public"]["Enums"]["booking_payment_status"];
          slot_id?: string | null;
          source?: Database["public"]["Enums"]["booking_source"];
          staff_id?: string | null;
          starts_at: string;
          status?: Database["public"]["Enums"]["booking_status"];
          subtotal_amount: number;
          tax_amount?: number;
          total_amount: number;
          updated_at?: string;
          visit_address?: string | null;
          visit_area?: string | null;
        };
        Update: {
          business_id?: string;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          code?: string;
          completed_at?: string | null;
          confirmed_at?: string | null;
          consumer_id?: string;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          coupon_id?: string | null;
          created_at?: string;
          currency?: string;
          discount_amount?: number;
          during?: never;
          ends_at?: string;
          external_ref?: string | null;
          fee_amount?: number;
          group_id?: string | null;
          guest_count?: number;
          id?: string;
          idempotency_key?: string | null;
          is_private?: boolean;
          listing_id?: string;
          location_id?: string | null;
          membership_id?: string | null;
          notes?: string | null;
          offer_discount_amount?: number;
          offer_label?: string | null;
          payer_mode?: string | null;
          payment_status?: Database["public"]["Enums"]["booking_payment_status"];
          slot_id?: string | null;
          source?: Database["public"]["Enums"]["booking_source"];
          staff_id?: string | null;
          starts_at?: string;
          status?: Database["public"]["Enums"]["booking_status"];
          subtotal_amount?: number;
          tax_amount?: number;
          total_amount?: number;
          updated_at?: string;
          visit_address?: string | null;
          visit_area?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "bookings_business_id_location_id_fkey";
            columns: ["business_id", "location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "bookings_business_id_slot_id_fkey";
            columns: ["business_id", "slot_id"];
            isOneToOne: false;
            referencedRelation: "slots";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "bookings_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "bookings_consumer_id_fkey";
            columns: ["consumer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_coupon_fk";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_group_fk";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_membership_fk";
            columns: ["membership_id"];
            isOneToOne: false;
            referencedRelation: "memberships";
            referencedColumns: ["id"];
          },
        ];
      };
      bucket_list_items: {
        Row: {
          added_by: string | null;
          bucket_list_id: string;
          business_id: string | null;
          created_at: string;
          id: string;
          listing_id: string | null;
          note: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          bucket_list_id: string;
          business_id?: string | null;
          created_at?: string;
          id?: string;
          listing_id?: string | null;
          note?: string | null;
          user_id: string;
        };
        Update: {
          added_by?: string | null;
          bucket_list_id?: string;
          business_id?: string | null;
          created_at?: string;
          id?: string;
          listing_id?: string | null;
          note?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bucket_list_items_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bucket_list_items_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bucket_list_items_list_fk";
            columns: ["bucket_list_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "bucket_lists";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "bucket_list_items_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      bucket_list_members: {
        Row: {
          bucket_list_id: string;
          created_at: string;
          invited_by: string | null;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bucket_list_id: string;
          created_at?: string;
          invited_by?: string | null;
          role?: string;
          user_id: string;
        };
        Update: {
          bucket_list_id?: string;
          created_at?: string;
          invited_by?: string | null;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bucket_list_members_bucket_list_id_fkey";
            columns: ["bucket_list_id"];
            isOneToOne: false;
            referencedRelation: "bucket_lists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bucket_list_members_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bucket_list_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bucket_lists: {
        Row: {
          created_at: string;
          group_id: string | null;
          id: string;
          name: string;
          share_token: string;
          updated_at: string;
          user_id: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          group_id?: string | null;
          id?: string;
          name: string;
          share_token?: string;
          updated_at?: string;
          user_id: string;
          visibility?: string;
        };
        Update: {
          created_at?: string;
          group_id?: string | null;
          id?: string;
          name?: string;
          share_token?: string;
          updated_at?: string;
          user_id?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bucket_lists_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      business_api_keys: {
        Row: {
          business_id: string;
          created_at: string;
          created_by: string | null;
          expires_at: string | null;
          id: string;
          key_hash: string;
          key_prefix: string;
          last_used_at: string | null;
          name: string;
          revoked_at: string | null;
          scopes: string[];
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          created_by?: string | null;
          expires_at?: string | null;
          id?: string;
          key_hash: string;
          key_prefix: string;
          last_used_at?: string | null;
          name: string;
          revoked_at?: string | null;
          scopes?: string[];
        };
        Update: {
          business_id?: string;
          created_at?: string;
          created_by?: string | null;
          expires_at?: string | null;
          id?: string;
          key_hash?: string;
          key_prefix?: string;
          last_used_at?: string | null;
          name?: string;
          revoked_at?: string | null;
          scopes?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "business_api_keys_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      business_hours: {
        Row: {
          business_id: string;
          closes_at: string;
          created_at: string;
          id: string;
          opens_at: string;
          updated_at: string;
          weekday: number;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          closes_at: string;
          created_at?: string;
          id?: string;
          opens_at: string;
          updated_at?: string;
          weekday: number;
        };
        Update: {
          business_id?: string;
          closes_at?: string;
          created_at?: string;
          id?: string;
          opens_at?: string;
          updated_at?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "business_hours_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      business_locations: {
        Row: {
          address_line1: string;
          address_line2: string | null;
          area: string | null;
          business_id: string;
          city: string;
          country_code: string;
          created_at: string;
          geo: unknown;
          id: string;
          is_primary: boolean;
          name: string;
          postal_code: string | null;
          province: string | null;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address_line1: string;
          address_line2?: string | null;
          area?: string | null;
          business_id: string;
          city: string;
          country_code?: string;
          created_at?: string;
          geo?: unknown;
          id?: string;
          is_primary?: boolean;
          name: string;
          postal_code?: string | null;
          province?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          address_line1?: string;
          address_line2?: string | null;
          area?: string | null;
          business_id?: string;
          city?: string;
          country_code?: string;
          created_at?: string;
          geo?: unknown;
          id?: string;
          is_primary?: boolean;
          name?: string;
          postal_code?: string | null;
          province?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_locations_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      business_members: {
        Row: {
          business_id: string;
          created_at: string;
          invited_by: string | null;
          role: Database["public"]["Enums"]["business_role"];
          status: Database["public"]["Enums"]["member_status"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          invited_by?: string | null;
          role: Database["public"]["Enums"]["business_role"];
          status?: Database["public"]["Enums"]["member_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          business_id?: string;
          created_at?: string;
          invited_by?: string | null;
          role?: Database["public"]["Enums"]["business_role"];
          status?: Database["public"]["Enums"]["member_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "business_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      business_photos: {
        Row: {
          alt: string | null;
          business_id: string;
          created_at: string;
          id: string;
          sort_order: number;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string | null;
          business_id: string;
          created_at?: string;
          id?: string;
          sort_order?: number;
          url: string;
        };
        Update: {
          alt?: string | null;
          business_id?: string;
          created_at?: string;
          id?: string;
          sort_order?: number;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "business_photos_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      business_private: {
        Row: {
          business_id: string;
          commission_bps: number | null;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          legal_name: string | null;
          payout_model: Database["public"]["Enums"]["payout_model"] | null;
          tax_id: string | null;
          updated_at: string;
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          commission_bps?: number | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          legal_name?: string | null;
          payout_model?: Database["public"]["Enums"]["payout_model"] | null;
          tax_id?: string | null;
          updated_at?: string;
          verified_at?: string | null;
        };
        Update: {
          business_id?: string;
          commission_bps?: number | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          legal_name?: string | null;
          payout_model?: Database["public"]["Enums"]["payout_model"] | null;
          tax_id?: string | null;
          updated_at?: string;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "business_private_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: true;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      businesses: {
        Row: {
          comes_to_you: boolean;
          cover_url: string | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          description: string | null;
          email: string | null;
          external_ref: string | null;
          id: string;
          is_verified: boolean;
          kind: Database["public"]["Enums"]["business_kind"];
          logo_url: string | null;
          name: string;
          phone: string | null;
          primary_category_id: string | null;
          provider_type: Database["public"]["Enums"]["provider_type"];
          rating_avg: number;
          rating_count: number;
          service_areas: string[];
          service_radius_km: number | null;
          slug: string;
          status: Database["public"]["Enums"]["business_status"];
          tagline: string | null;
          timezone: string;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          comes_to_you?: boolean;
          cover_url?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string | null;
          email?: string | null;
          external_ref?: string | null;
          id?: string;
          is_verified?: boolean;
          kind: Database["public"]["Enums"]["business_kind"];
          logo_url?: string | null;
          name: string;
          phone?: string | null;
          primary_category_id?: string | null;
          provider_type: Database["public"]["Enums"]["provider_type"];
          rating_avg?: number;
          rating_count?: number;
          service_areas?: string[];
          service_radius_km?: number | null;
          slug: string;
          status?: Database["public"]["Enums"]["business_status"];
          tagline?: string | null;
          timezone?: string;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          comes_to_you?: boolean;
          cover_url?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string | null;
          email?: string | null;
          external_ref?: string | null;
          id?: string;
          is_verified?: boolean;
          kind?: Database["public"]["Enums"]["business_kind"];
          logo_url?: string | null;
          name?: string;
          phone?: string | null;
          primary_category_id?: string | null;
          provider_type?: Database["public"]["Enums"]["provider_type"];
          rating_avg?: number;
          rating_count?: number;
          service_areas?: string[];
          service_radius_km?: number | null;
          slug?: string;
          status?: Database["public"]["Enums"]["business_status"];
          tagline?: string | null;
          timezone?: string;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "businesses_primary_category_id_fkey";
            columns: ["primary_category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          business_kind: Database["public"]["Enums"]["business_kind"] | null;
          description: string | null;
          icon: string | null;
          id: string;
          is_active: boolean;
          is_group: boolean;
          kind: Database["public"]["Enums"]["category_kind"];
          name: string;
          parent_id: string | null;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          business_kind?: Database["public"]["Enums"]["business_kind"] | null;
          description?: string | null;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          is_group?: boolean;
          kind: Database["public"]["Enums"]["category_kind"];
          name: string;
          parent_id?: string | null;
          slug: string;
          sort_order?: number;
        };
        Update: {
          business_kind?: Database["public"]["Enums"]["business_kind"] | null;
          description?: string | null;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          is_group?: boolean;
          kind?: Database["public"]["Enums"]["category_kind"];
          name?: string;
          parent_id?: string | null;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_participants: {
        Row: {
          conversation_id: string;
          is_muted: boolean;
          joined_at: string;
          last_read_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          is_muted?: boolean;
          joined_at?: string;
          last_read_at?: string | null;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          is_muted?: boolean;
          joined_at?: string;
          last_read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          booking_id: string | null;
          business_id: string | null;
          created_at: string;
          created_by: string | null;
          group_id: string | null;
          id: string;
          last_message_at: string | null;
          type: Database["public"]["Enums"]["conversation_type"];
        };
        ComputedFields: never;
        Insert: {
          booking_id?: string | null;
          business_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          group_id?: string | null;
          id?: string;
          last_message_at?: string | null;
          type: Database["public"]["Enums"]["conversation_type"];
        };
        Update: {
          booking_id?: string | null;
          business_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          group_id?: string | null;
          id?: string;
          last_message_at?: string | null;
          type?: Database["public"]["Enums"]["conversation_type"];
        };
        Relationships: [
          {
            foreignKeyName: "conversations_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: true;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      coupon_redemptions: {
        Row: {
          booking_id: string;
          business_id: string | null;
          coupon_id: string;
          created_at: string;
          discount_amount: number;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          business_id?: string | null;
          coupon_id: string;
          created_at?: string;
          discount_amount: number;
          id?: string;
          user_id: string;
        };
        Update: {
          booking_id?: string;
          business_id?: string | null;
          coupon_id?: string;
          created_at?: string;
          discount_amount?: number;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coupon_redemptions_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
        ];
      };
      coupons: {
        Row: {
          business_id: string | null;
          code: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          description: string | null;
          discount_type: Database["public"]["Enums"]["discount_type"];
          discount_value: number;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          is_public: boolean;
          listing_ids: string[] | null;
          max_discount_amount: number | null;
          max_redemptions: number | null;
          min_subtotal_amount: number;
          per_user_limit: number | null;
          starts_at: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          business_id?: string | null;
          code: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string | null;
          discount_type: Database["public"]["Enums"]["discount_type"];
          discount_value: number;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          is_public?: boolean;
          listing_ids?: string[] | null;
          max_discount_amount?: number | null;
          max_redemptions?: number | null;
          min_subtotal_amount?: number;
          per_user_limit?: number | null;
          starts_at?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          business_id?: string | null;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string | null;
          discount_type?: Database["public"]["Enums"]["discount_type"];
          discount_value?: number;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          is_public?: boolean;
          listing_ids?: string[] | null;
          max_discount_amount?: number | null;
          max_redemptions?: number | null;
          min_subtotal_amount?: number;
          per_user_limit?: number | null;
          starts_at?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coupons_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      group_likes: {
        Row: {
          business_id: string | null;
          created_at: string;
          group_id: string;
          id: string;
          listing_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          business_id?: string | null;
          created_at?: string;
          group_id: string;
          id?: string;
          listing_id?: string | null;
          user_id: string;
        };
        Update: {
          business_id?: string | null;
          created_at?: string;
          group_id?: string;
          id?: string;
          listing_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_likes_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_likes_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_likes_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_match_requests: {
        Row: {
          created_at: string;
          created_by: string | null;
          from_group_id: string;
          id: string;
          status: Database["public"]["Enums"]["match_request_status"];
          to_group_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          from_group_id: string;
          id?: string;
          status?: Database["public"]["Enums"]["match_request_status"];
          to_group_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          from_group_id?: string;
          id?: string;
          status?: Database["public"]["Enums"]["match_request_status"];
          to_group_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_match_requests_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_match_requests_from_group_id_fkey";
            columns: ["from_group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_match_requests_to_group_id_fkey";
            columns: ["to_group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          created_at: string;
          group_id: string;
          interest_tag_ids: string[];
          invited_by: string | null;
          joined_at: string | null;
          role: Database["public"]["Enums"]["group_role"];
          status: Database["public"]["Enums"]["group_member_status"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          group_id: string;
          interest_tag_ids?: string[];
          invited_by?: string | null;
          joined_at?: string | null;
          role?: Database["public"]["Enums"]["group_role"];
          status: Database["public"]["Enums"]["group_member_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          group_id?: string;
          interest_tag_ids?: string[];
          invited_by?: string | null;
          joined_at?: string | null;
          role?: Database["public"]["Enums"]["group_role"];
          status?: Database["public"]["Enums"]["group_member_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plan_options: {
        Row: {
          added_by: string | null;
          created_at: string;
          id: string;
          listing_id: string;
          plan_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          created_at?: string;
          id?: string;
          listing_id: string;
          plan_id: string;
        };
        Update: {
          added_by?: string | null;
          created_at?: string;
          id?: string;
          listing_id?: string;
          plan_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plan_options_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_options_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_options_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "group_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plan_people: {
        Row: {
          created_at: string;
          plan_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          plan_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          plan_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plan_people_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "group_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_people_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plan_shares: {
        Row: {
          amount: number;
          created_at: string;
          paid_at: string | null;
          paid_by: string | null;
          provider: string | null;
          provider_ref: string | null;
          split_id: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          paid_at?: string | null;
          paid_by?: string | null;
          provider?: string | null;
          provider_ref?: string | null;
          split_id: string;
          status?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          paid_at?: string | null;
          paid_by?: string | null;
          provider?: string | null;
          provider_ref?: string | null;
          split_id?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plan_shares_paid_by_fkey";
            columns: ["paid_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_shares_split_id_fkey";
            columns: ["split_id"];
            isOneToOne: false;
            referencedRelation: "group_plan_splits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_shares_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plan_splits: {
        Row: {
          booking_id: string | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          hold_until: string | null;
          id: string;
          mode: string;
          plan_id: string;
          total_amount: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          hold_until?: string | null;
          id?: string;
          mode?: string;
          plan_id: string;
          total_amount: number;
          updated_at?: string;
        };
        Update: {
          booking_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          hold_until?: string | null;
          id?: string;
          mode?: string;
          plan_id?: string;
          total_amount?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plan_splits_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_splits_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_splits_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: true;
            referencedRelation: "group_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plan_tasks: {
        Row: {
          assignee_id: string | null;
          created_at: string;
          created_by: string | null;
          done_at: string | null;
          done_by: string | null;
          due_on: string | null;
          id: string;
          plan_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          assignee_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          done_at?: string | null;
          done_by?: string | null;
          due_on?: string | null;
          id?: string;
          plan_id: string;
          title: string;
        };
        Update: {
          assignee_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          done_at?: string | null;
          done_by?: string | null;
          due_on?: string | null;
          id?: string;
          plan_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plan_tasks_assignee_id_fkey";
            columns: ["assignee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_tasks_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_tasks_done_by_fkey";
            columns: ["done_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_tasks_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "group_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plan_votes: {
        Row: {
          created_at: string;
          option_id: string;
          plan_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          option_id: string;
          plan_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          option_id?: string;
          plan_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plan_votes_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "group_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plan_votes_plan_id_option_id_fkey";
            columns: ["plan_id", "option_id"];
            isOneToOne: false;
            referencedRelation: "group_plan_options";
            referencedColumns: ["plan_id", "id"];
          },
          {
            foreignKeyName: "group_plan_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_plans: {
        Row: {
          booked_at: string | null;
          booked_by: string | null;
          booking_id: string | null;
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          decided_option_id: string | null;
          end_date: string | null;
          group_id: string;
          id: string;
          kind: Database["public"]["Enums"]["group_plan_kind"];
          place: string | null;
          split_equally: boolean;
          start_date: string | null;
          status: Database["public"]["Enums"]["group_plan_status"];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          booked_at?: string | null;
          booked_by?: string | null;
          booking_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          decided_option_id?: string | null;
          end_date?: string | null;
          group_id: string;
          id?: string;
          kind?: Database["public"]["Enums"]["group_plan_kind"];
          place?: string | null;
          split_equally?: boolean;
          start_date?: string | null;
          status?: Database["public"]["Enums"]["group_plan_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          booked_at?: string | null;
          booked_by?: string | null;
          booking_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          decided_option_id?: string | null;
          end_date?: string | null;
          group_id?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["group_plan_kind"];
          place?: string | null;
          split_equally?: boolean;
          start_date?: string | null;
          status?: Database["public"]["Enums"]["group_plan_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_plans_booked_by_fkey";
            columns: ["booked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plans_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plans_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_plans_decided_option_fk";
            columns: ["id", "decided_option_id"];
            isOneToOne: false;
            referencedRelation: "group_plan_options";
            referencedColumns: ["plan_id", "id"];
          },
          {
            foreignKeyName: "group_plans_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_poll_votes: {
        Row: {
          created_at: string;
          option_index: number;
          poll_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          option_index: number;
          poll_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          option_index?: number;
          poll_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_poll_votes_poll_id_fkey";
            columns: ["poll_id"];
            isOneToOne: false;
            referencedRelation: "group_polls";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_poll_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_polls: {
        Row: {
          closed_at: string | null;
          created_at: string;
          created_by: string | null;
          group_id: string;
          id: string;
          options: string[];
          question: string;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          group_id: string;
          id?: string;
          options: string[];
          question: string;
        };
        Update: {
          closed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          group_id?: string;
          id?: string;
          options?: string[];
          question?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_polls_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_polls_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_suggestion_votes: {
        Row: {
          created_at: string;
          suggestion_id: string;
          user_id: string;
          vote: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          suggestion_id: string;
          user_id: string;
          vote: string;
        };
        Update: {
          created_at?: string;
          suggestion_id?: string;
          user_id?: string;
          vote?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_suggestion_votes_suggestion_id_fkey";
            columns: ["suggestion_id"];
            isOneToOne: false;
            referencedRelation: "group_suggestions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_suggestion_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_suggestions: {
        Row: {
          business_id: string | null;
          created_at: string;
          decided_at: string | null;
          group_id: string;
          id: string;
          listing_id: string | null;
          note: string | null;
          status: Database["public"]["Enums"]["group_suggestion_status"];
          suggested_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          business_id?: string | null;
          created_at?: string;
          decided_at?: string | null;
          group_id: string;
          id?: string;
          listing_id?: string | null;
          note?: string | null;
          status?: Database["public"]["Enums"]["group_suggestion_status"];
          suggested_by?: string | null;
        };
        Update: {
          business_id?: string | null;
          created_at?: string;
          decided_at?: string | null;
          group_id?: string;
          id?: string;
          listing_id?: string | null;
          note?: string | null;
          status?: Database["public"]["Enums"]["group_suggestion_status"];
          suggested_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "group_suggestions_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_suggestions_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_suggestions_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_suggestions_suggested_by_fkey";
            columns: ["suggested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_type_categories: {
        Row: {
          category_id: string;
          type: Database["public"]["Enums"]["group_type"];
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          type: Database["public"]["Enums"]["group_type"];
        };
        Update: {
          category_id?: string;
          type?: Database["public"]["Enums"]["group_type"];
        };
        Relationships: [
          {
            foreignKeyName: "group_type_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          cover_url: string | null;
          created_at: string;
          description: string | null;
          destination_city: string | null;
          destination_geo: unknown;
          end_date: string | null;
          hide_phone: boolean;
          host_business_id: string | null;
          id: string;
          interest_tag_ids: string[];
          invite_code: string;
          invite_token: string;
          is_open_to_match: boolean;
          likes_visibility: Database["public"]["Enums"]["likes_visibility"];
          max_members: number;
          name: string;
          owner_id: string;
          requires_approval: boolean;
          sharing_enabled: boolean;
          start_date: string | null;
          trip_slot_id: string | null;
          type: Database["public"]["Enums"]["group_type"] | null;
          updated_at: string;
          verified_only: boolean;
          visibility: Database["public"]["Enums"]["group_visibility"];
          women_only: boolean;
        };
        ComputedFields: never;
        Insert: {
          cover_url?: string | null;
          created_at?: string;
          description?: string | null;
          destination_city?: string | null;
          destination_geo?: unknown;
          end_date?: string | null;
          hide_phone?: boolean;
          host_business_id?: string | null;
          id?: string;
          interest_tag_ids?: string[];
          invite_code?: string;
          invite_token?: string;
          is_open_to_match?: boolean;
          likes_visibility?: Database["public"]["Enums"]["likes_visibility"];
          max_members?: number;
          name: string;
          owner_id: string;
          requires_approval?: boolean;
          sharing_enabled?: boolean;
          start_date?: string | null;
          trip_slot_id?: string | null;
          type?: Database["public"]["Enums"]["group_type"] | null;
          updated_at?: string;
          verified_only?: boolean;
          visibility?: Database["public"]["Enums"]["group_visibility"];
          women_only?: boolean;
        };
        Update: {
          cover_url?: string | null;
          created_at?: string;
          description?: string | null;
          destination_city?: string | null;
          destination_geo?: unknown;
          end_date?: string | null;
          hide_phone?: boolean;
          host_business_id?: string | null;
          id?: string;
          interest_tag_ids?: string[];
          invite_code?: string;
          invite_token?: string;
          is_open_to_match?: boolean;
          likes_visibility?: Database["public"]["Enums"]["likes_visibility"];
          max_members?: number;
          name?: string;
          owner_id?: string;
          requires_approval?: boolean;
          sharing_enabled?: boolean;
          start_date?: string | null;
          trip_slot_id?: string | null;
          type?: Database["public"]["Enums"]["group_type"] | null;
          updated_at?: string;
          verified_only?: boolean;
          visibility?: Database["public"]["Enums"]["group_visibility"];
          women_only?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "groups_host_business_id_fkey";
            columns: ["host_business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "groups_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "groups_trip_slot_id_fkey";
            columns: ["trip_slot_id"];
            isOneToOne: true;
            referencedRelation: "slots";
            referencedColumns: ["id"];
          },
        ];
      };
      interest_tag_links: {
        Row: {
          interest_tag_id: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          interest_tag_id: string;
          tag_id: string;
        };
        Update: {
          interest_tag_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interest_tag_links_interest_tag_id_fkey";
            columns: ["interest_tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "interest_tag_links_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      legal_acceptances: {
        Row: {
          accepted_at: string;
          document_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string;
          document_id: string;
          user_id: string;
        };
        Update: {
          accepted_at?: string;
          document_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "legal_acceptances_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "legal_documents";
            referencedColumns: ["id"];
          },
        ];
      };
      legal_documents: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          published_at: string | null;
          title: string;
          type: Database["public"]["Enums"]["legal_document_type"];
          version: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          title: string;
          type: Database["public"]["Enums"]["legal_document_type"];
          version: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          title?: string;
          type?: Database["public"]["Enums"]["legal_document_type"];
          version?: string;
        };
        Relationships: [];
      };
      listing_itinerary_steps: {
        Row: {
          business_id: string;
          created_at: string;
          day_from: number | null;
          day_to: number | null;
          description: string | null;
          duration_minutes: number | null;
          id: string;
          listing_id: string;
          position: number;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          day_from?: number | null;
          day_to?: number | null;
          description?: string | null;
          duration_minutes?: number | null;
          id?: string;
          listing_id: string;
          position: number;
          title: string;
        };
        Update: {
          business_id?: string;
          created_at?: string;
          day_from?: number | null;
          day_to?: number | null;
          description?: string | null;
          duration_minutes?: number | null;
          id?: string;
          listing_id?: string;
          position?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_itinerary_steps_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      listing_media: {
        Row: {
          alt: string | null;
          business_id: string;
          created_at: string;
          id: string;
          listing_id: string;
          sort_order: number;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string | null;
          business_id: string;
          created_at?: string;
          id?: string;
          listing_id: string;
          sort_order?: number;
          url: string;
        };
        Update: {
          alt?: string | null;
          business_id?: string;
          created_at?: string;
          id?: string;
          listing_id?: string;
          sort_order?: number;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_media_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      listing_options: {
        Row: {
          business_id: string;
          description: string | null;
          duration_minutes: number | null;
          external_ref: string | null;
          id: string;
          is_active: boolean;
          listing_id: string;
          max_quantity: number | null;
          name: string;
          price_amount: number;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          description?: string | null;
          duration_minutes?: number | null;
          external_ref?: string | null;
          id?: string;
          is_active?: boolean;
          listing_id: string;
          max_quantity?: number | null;
          name: string;
          price_amount: number;
          sort_order?: number;
        };
        Update: {
          business_id?: string;
          description?: string | null;
          duration_minutes?: number | null;
          external_ref?: string | null;
          id?: string;
          is_active?: boolean;
          listing_id?: string;
          max_quantity?: number | null;
          name?: string;
          price_amount?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "listing_options_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      listing_staff: {
        Row: {
          business_id: string;
          listing_id: string;
          staff_id: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          listing_id: string;
          staff_id: string;
        };
        Update: {
          business_id?: string;
          listing_id?: string;
          staff_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_staff_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "listing_staff_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      listing_tags: {
        Row: {
          business_id: string;
          listing_id: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          listing_id: string;
          tag_id: string;
        };
        Update: {
          business_id?: string;
          listing_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_tags_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "listing_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_views: {
        Row: {
          business_id: string;
          id: number;
          listing_id: string | null;
          session_key: string | null;
          source: string;
          viewed_at: string;
          viewer_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          id?: never;
          listing_id?: string | null;
          session_key?: string | null;
          source?: string;
          viewed_at?: string;
          viewer_id?: string | null;
        };
        Update: {
          business_id?: string;
          id?: never;
          listing_id?: string | null;
          session_key?: string | null;
          source?: string;
          viewed_at?: string;
          viewer_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listing_views_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_views_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listings: {
        Row: {
          accepting_bookings: boolean;
          activity_level: string | null;
          address_line1: string | null;
          booking_count: number;
          booking_cutoff_minutes: number;
          booking_mode: Database["public"]["Enums"]["booking_mode"];
          buffer_minutes: number;
          business_id: string;
          cancellation_policy: Database["public"]["Enums"]["cancellation_policy"];
          category_id: string | null;
          city: string;
          comes_to_you: boolean | null;
          created_at: string;
          cuisine: string | null;
          currency: string;
          description: string | null;
          duration_minutes: number;
          early_bird_days: number | null;
          early_bird_percent: number | null;
          excludes: string[];
          external_ref: string | null;
          group_discount_min_guests: number | null;
          group_discount_percent: number | null;
          highlights: string[];
          id: string;
          includes: string[];
          instant_book: boolean;
          is_group_trip: boolean;
          languages: string[];
          location_id: string | null;
          max_guests: number;
          meeting_point: unknown;
          meeting_point_notes: string | null;
          min_age: number | null;
          min_guests: number;
          pets_allowed: boolean;
          popularity_score: number;
          postal_code: string | null;
          price_amount: number;
          price_unit: Database["public"]["Enums"]["price_unit"];
          private_max_guests: number;
          private_price_amount: number | null;
          province: string | null;
          published_at: string | null;
          rating_avg: number;
          rating_count: number;
          search_vector: unknown;
          skill_level: string | null;
          slot_interval_minutes: number;
          slug: string;
          status: Database["public"]["Enums"]["listing_status"];
          submitted_at: string | null;
          summary: string | null;
          title: string;
          type: Database["public"]["Enums"]["listing_type"];
          updated_at: string;
          what_to_bring: string[];
          wizard_step: string | null;
        };
        ComputedFields: never;
        Insert: {
          accepting_bookings?: boolean;
          activity_level?: string | null;
          address_line1?: string | null;
          booking_count?: number;
          booking_cutoff_minutes?: number;
          booking_mode: Database["public"]["Enums"]["booking_mode"];
          buffer_minutes?: number;
          business_id: string;
          cancellation_policy?: Database["public"]["Enums"]["cancellation_policy"];
          category_id?: string | null;
          city: string;
          comes_to_you?: boolean | null;
          created_at?: string;
          cuisine?: string | null;
          currency?: string;
          description?: string | null;
          duration_minutes: number;
          early_bird_days?: number | null;
          early_bird_percent?: number | null;
          excludes?: string[];
          external_ref?: string | null;
          group_discount_min_guests?: number | null;
          group_discount_percent?: number | null;
          highlights?: string[];
          id?: string;
          includes?: string[];
          instant_book?: boolean;
          is_group_trip?: boolean;
          languages?: string[];
          location_id?: string | null;
          max_guests?: number;
          meeting_point?: unknown;
          meeting_point_notes?: string | null;
          min_age?: number | null;
          min_guests?: number;
          pets_allowed?: boolean;
          popularity_score?: number;
          postal_code?: string | null;
          price_amount: number;
          price_unit?: Database["public"]["Enums"]["price_unit"];
          private_max_guests?: number;
          private_price_amount?: number | null;
          province?: string | null;
          published_at?: string | null;
          rating_avg?: number;
          rating_count?: number;
          search_vector?: never;
          skill_level?: string | null;
          slot_interval_minutes?: number;
          slug: string;
          status?: Database["public"]["Enums"]["listing_status"];
          submitted_at?: string | null;
          summary?: string | null;
          title: string;
          type: Database["public"]["Enums"]["listing_type"];
          updated_at?: string;
          what_to_bring?: string[];
          wizard_step?: string | null;
        };
        Update: {
          accepting_bookings?: boolean;
          activity_level?: string | null;
          address_line1?: string | null;
          booking_count?: number;
          booking_cutoff_minutes?: number;
          booking_mode?: Database["public"]["Enums"]["booking_mode"];
          buffer_minutes?: number;
          business_id?: string;
          cancellation_policy?: Database["public"]["Enums"]["cancellation_policy"];
          category_id?: string | null;
          city?: string;
          comes_to_you?: boolean | null;
          created_at?: string;
          cuisine?: string | null;
          currency?: string;
          description?: string | null;
          duration_minutes?: number;
          early_bird_days?: number | null;
          early_bird_percent?: number | null;
          excludes?: string[];
          external_ref?: string | null;
          group_discount_min_guests?: number | null;
          group_discount_percent?: number | null;
          highlights?: string[];
          id?: string;
          includes?: string[];
          instant_book?: boolean;
          is_group_trip?: boolean;
          languages?: string[];
          location_id?: string | null;
          max_guests?: number;
          meeting_point?: unknown;
          meeting_point_notes?: string | null;
          min_age?: number | null;
          min_guests?: number;
          pets_allowed?: boolean;
          popularity_score?: number;
          postal_code?: string | null;
          price_amount?: number;
          price_unit?: Database["public"]["Enums"]["price_unit"];
          private_max_guests?: number;
          private_price_amount?: number | null;
          province?: string | null;
          published_at?: string | null;
          rating_avg?: number;
          rating_count?: number;
          search_vector?: never;
          skill_level?: string | null;
          slot_interval_minutes?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["listing_status"];
          submitted_at?: string | null;
          summary?: string | null;
          title?: string;
          type?: Database["public"]["Enums"]["listing_type"];
          updated_at?: string;
          what_to_bring?: string[];
          wizard_step?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listings_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listings_business_id_location_id_fkey";
            columns: ["business_id", "location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "listings_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      membership_plans: {
        Row: {
          benefits: NonNullable<Json>;
          business_id: string | null;
          created_at: string;
          currency: string;
          description: string | null;
          discount_percent: number | null;
          id: string;
          included_sessions: number | null;
          interval: Database["public"]["Enums"]["membership_interval"];
          is_active: boolean;
          name: string;
          price_amount: number;
          provider: string | null;
          provider_plan_ref: string | null;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          benefits?: NonNullable<Json>;
          business_id?: string | null;
          created_at?: string;
          currency?: string;
          description?: string | null;
          discount_percent?: number | null;
          id?: string;
          included_sessions?: number | null;
          interval: Database["public"]["Enums"]["membership_interval"];
          is_active?: boolean;
          name: string;
          price_amount: number;
          provider?: string | null;
          provider_plan_ref?: string | null;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          benefits?: NonNullable<Json>;
          business_id?: string | null;
          created_at?: string;
          currency?: string;
          description?: string | null;
          discount_percent?: number | null;
          id?: string;
          included_sessions?: number | null;
          interval?: Database["public"]["Enums"]["membership_interval"];
          is_active?: boolean;
          name?: string;
          price_amount?: number;
          provider?: string | null;
          provider_plan_ref?: string | null;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "membership_plans_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      memberships: {
        Row: {
          business_id: string | null;
          cancel_at_period_end: boolean;
          cancelled_at: string | null;
          created_at: string;
          current_period_end: string | null;
          external_ref: string | null;
          id: string;
          plan_id: string;
          provider: string | null;
          provider_subscription_ref: string | null;
          sessions_remaining: number | null;
          started_at: string;
          status: Database["public"]["Enums"]["membership_status"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          business_id?: string | null;
          cancel_at_period_end?: boolean;
          cancelled_at?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          external_ref?: string | null;
          id?: string;
          plan_id: string;
          provider?: string | null;
          provider_subscription_ref?: string | null;
          sessions_remaining?: number | null;
          started_at?: string;
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          business_id?: string | null;
          cancel_at_period_end?: boolean;
          cancelled_at?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          external_ref?: string | null;
          id?: string;
          plan_id?: string;
          provider?: string | null;
          provider_subscription_ref?: string | null;
          sessions_remaining?: number | null;
          started_at?: string;
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "memberships_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "membership_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          attachments: NonNullable<Json>;
          body: string | null;
          conversation_id: string;
          created_at: string;
          deleted_at: string | null;
          edited_at: string | null;
          id: string;
          sender_business_id: string | null;
          sender_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          attachments?: NonNullable<Json>;
          body?: string | null;
          conversation_id: string;
          created_at?: string;
          deleted_at?: string | null;
          edited_at?: string | null;
          id?: string;
          sender_business_id?: string | null;
          sender_id?: string | null;
        };
        Update: {
          attachments?: NonNullable<Json>;
          body?: string | null;
          conversation_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          edited_at?: string | null;
          id?: string;
          sender_business_id?: string | null;
          sender_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_business_id_fkey";
            columns: ["sender_business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          read_at?: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      payment_customers: {
        Row: {
          created_at: string;
          provider: string;
          provider_customer_ref: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          provider: string;
          provider_customer_ref: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          provider?: string;
          provider_customer_ref?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          amount: number;
          booking_id: string | null;
          business_id: string | null;
          collected_by: Database["public"]["Enums"]["payout_model"];
          created_at: string;
          currency: string;
          failure_reason: string | null;
          id: string;
          membership_id: string | null;
          metadata: NonNullable<Json>;
          method: string | null;
          method_summary: string | null;
          paid_at: string | null;
          payer_id: string | null;
          platform_fee_amount: number;
          provider: string;
          provider_account_ref: string | null;
          provider_transaction_ref: string | null;
          recorded_by: string | null;
          status: Database["public"]["Enums"]["payment_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          booking_id?: string | null;
          business_id?: string | null;
          collected_by: Database["public"]["Enums"]["payout_model"];
          created_at?: string;
          currency?: string;
          failure_reason?: string | null;
          id?: string;
          membership_id?: string | null;
          metadata?: NonNullable<Json>;
          method?: string | null;
          method_summary?: string | null;
          paid_at?: string | null;
          payer_id?: string | null;
          platform_fee_amount?: number;
          provider: string;
          provider_account_ref?: string | null;
          provider_transaction_ref?: string | null;
          recorded_by?: string | null;
          status?: Database["public"]["Enums"]["payment_status"];
          updated_at?: string;
        };
        Update: {
          amount?: number;
          booking_id?: string | null;
          business_id?: string | null;
          collected_by?: Database["public"]["Enums"]["payout_model"];
          created_at?: string;
          currency?: string;
          failure_reason?: string | null;
          id?: string;
          membership_id?: string | null;
          metadata?: NonNullable<Json>;
          method?: string | null;
          method_summary?: string | null;
          paid_at?: string | null;
          payer_id?: string | null;
          platform_fee_amount?: number;
          provider?: string;
          provider_account_ref?: string | null;
          provider_transaction_ref?: string | null;
          recorded_by?: string | null;
          status?: Database["public"]["Enums"]["payment_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_business_id_booking_id_fkey";
            columns: ["business_id", "booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "payments_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_membership_fk";
            columns: ["membership_id"];
            isOneToOne: false;
            referencedRelation: "memberships";
            referencedColumns: ["id"];
          },
        ];
      };
      payout_accounts: {
        Row: {
          account_number_last4: string | null;
          account_title: string;
          bank_name: string | null;
          business_id: string;
          created_at: string;
          iban_masked: string | null;
          id: string;
          is_default: boolean;
          provider: string;
          provider_account_ref: string | null;
          updated_at: string;
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_number_last4?: string | null;
          account_title: string;
          bank_name?: string | null;
          business_id: string;
          created_at?: string;
          iban_masked?: string | null;
          id?: string;
          is_default?: boolean;
          provider: string;
          provider_account_ref?: string | null;
          updated_at?: string;
          verified_at?: string | null;
        };
        Update: {
          account_number_last4?: string | null;
          account_title?: string;
          bank_name?: string | null;
          business_id?: string;
          created_at?: string;
          iban_masked?: string | null;
          id?: string;
          is_default?: boolean;
          provider?: string;
          provider_account_ref?: string | null;
          updated_at?: string;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payout_accounts_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      payout_items: {
        Row: {
          business_id: string;
          fee_amount: number;
          gross_amount: number;
          net_amount: number;
          payment_id: string;
          payout_id: string;
          refund_amount: number;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          fee_amount?: number;
          gross_amount: number;
          net_amount: number;
          payment_id: string;
          payout_id: string;
          refund_amount?: number;
        };
        Update: {
          business_id?: string;
          fee_amount?: number;
          gross_amount?: number;
          net_amount?: number;
          payment_id?: string;
          payout_id?: string;
          refund_amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: "payout_items_business_id_payment_id_fkey";
            columns: ["business_id", "payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "payout_items_business_id_payout_id_fkey";
            columns: ["business_id", "payout_id"];
            isOneToOne: false;
            referencedRelation: "payouts";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      payouts: {
        Row: {
          amount: number;
          business_id: string;
          created_at: string;
          currency: string;
          id: string;
          paid_at: string | null;
          payout_account_id: string | null;
          period_end: string | null;
          period_start: string | null;
          provider: string | null;
          provider_payout_ref: string | null;
          status: Database["public"]["Enums"]["payout_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          business_id: string;
          created_at?: string;
          currency?: string;
          id?: string;
          paid_at?: string | null;
          payout_account_id?: string | null;
          period_end?: string | null;
          period_start?: string | null;
          provider?: string | null;
          provider_payout_ref?: string | null;
          status?: Database["public"]["Enums"]["payout_status"];
          updated_at?: string;
        };
        Update: {
          amount?: number;
          business_id?: string;
          created_at?: string;
          currency?: string;
          id?: string;
          paid_at?: string | null;
          payout_account_id?: string | null;
          period_end?: string | null;
          period_start?: string | null;
          provider?: string | null;
          provider_payout_ref?: string | null;
          status?: Database["public"]["Enums"]["payout_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payouts_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payouts_business_id_payout_account_id_fkey";
            columns: ["business_id", "payout_account_id"];
            isOneToOne: false;
            referencedRelation: "payout_accounts";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      place_recommendations: {
        Row: {
          address: string | null;
          admin_notes: string | null;
          area: string | null;
          business_id: string | null;
          category_id: string | null;
          city: string | null;
          contact_handle: string | null;
          contact_phone: string | null;
          created_at: string;
          geo: unknown;
          id: string;
          name: string;
          note: string | null;
          provider_type: Database["public"]["Enums"]["provider_type"] | null;
          status: Database["public"]["Enums"]["recommendation_status"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          admin_notes?: string | null;
          area?: string | null;
          business_id?: string | null;
          category_id?: string | null;
          city?: string | null;
          contact_handle?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          geo?: unknown;
          id?: string;
          name: string;
          note?: string | null;
          provider_type?: Database["public"]["Enums"]["provider_type"] | null;
          status?: Database["public"]["Enums"]["recommendation_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          address?: string | null;
          admin_notes?: string | null;
          area?: string | null;
          business_id?: string | null;
          category_id?: string | null;
          city?: string | null;
          contact_handle?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          geo?: unknown;
          id?: string;
          name?: string;
          note?: string | null;
          provider_type?: Database["public"]["Enums"]["provider_type"] | null;
          status?: Database["public"]["Enums"]["recommendation_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "place_recommendations_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "place_recommendations_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_admins: {
        Row: {
          granted_at: string;
          granted_by: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          granted_at?: string;
          granted_by?: string | null;
          user_id: string;
        };
        Update: {
          granted_at?: string;
          granted_by?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      platform_settings: {
        Row: {
          description: string | null;
          is_public: boolean;
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          is_public?: boolean;
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: NonNullable<Json>;
        };
        Update: {
          description?: string | null;
          is_public?: boolean;
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      profile_private: {
        Row: {
          date_of_birth: string | null;
          email: string | null;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          emergency_contact_relation: string | null;
          first_name: string | null;
          last_name: string | null;
          locale: string;
          notification_prefs: NonNullable<Json>;
          phone: string | null;
          privacy_prefs: NonNullable<Json>;
          pronouns: string | null;
          sign_up_completed_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          date_of_birth?: string | null;
          email?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          emergency_contact_relation?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          locale?: string;
          notification_prefs?: NonNullable<Json>;
          phone?: string | null;
          privacy_prefs?: NonNullable<Json>;
          pronouns?: string | null;
          sign_up_completed_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          date_of_birth?: string | null;
          email?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          emergency_contact_relation?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          locale?: string;
          notification_prefs?: NonNullable<Json>;
          phone?: string | null;
          privacy_prefs?: NonNullable<Json>;
          pronouns?: string | null;
          sign_up_completed_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
          display_name: string;
          home_city: string | null;
          id: string;
          identity_verified_at: string | null;
          personality_badge_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          home_city?: string | null;
          id: string;
          identity_verified_at?: string | null;
          personality_badge_id?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          home_city?: string | null;
          id?: string;
          identity_verified_at?: string | null;
          personality_badge_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_personality_badge_fk";
            columns: ["personality_badge_id"];
            isOneToOne: false;
            referencedRelation: "badges";
            referencedColumns: ["id"];
          },
        ];
      };
      push_tokens: {
        Row: {
          created_at: string;
          device_name: string | null;
          id: string;
          last_seen_at: string;
          platform: Database["public"]["Enums"]["device_platform"];
          token: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          device_name?: string | null;
          id?: string;
          last_seen_at?: string;
          platform: Database["public"]["Enums"]["device_platform"];
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          device_name?: string | null;
          id?: string;
          last_seen_at?: string;
          platform?: Database["public"]["Enums"]["device_platform"];
          token?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      quiz_answers: {
        Row: {
          icon: string | null;
          id: string;
          image_url: string | null;
          label: string;
          question_id: string;
          sort_order: number;
          trait_weights: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          icon?: string | null;
          id?: string;
          image_url?: string | null;
          label: string;
          question_id: string;
          sort_order?: number;
          trait_weights?: NonNullable<Json>;
        };
        Update: {
          icon?: string | null;
          id?: string;
          image_url?: string | null;
          label?: string;
          question_id?: string;
          sort_order?: number;
          trait_weights?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "quiz_questions";
            referencedColumns: ["id"];
          },
        ];
      };
      quiz_questions: {
        Row: {
          config: NonNullable<Json>;
          id: string;
          image_url: string | null;
          is_active: boolean;
          kind: Database["public"]["Enums"]["quiz_question_kind"];
          prompt: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          config?: NonNullable<Json>;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          kind?: Database["public"]["Enums"]["quiz_question_kind"];
          prompt: string;
          sort_order?: number;
        };
        Update: {
          config?: NonNullable<Json>;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          kind?: Database["public"]["Enums"]["quiz_question_kind"];
          prompt?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      quiz_results: {
        Row: {
          adjusted: boolean;
          answer_ids: string[];
          answers: NonNullable<Json>;
          badge_id: string | null;
          company: number | null;
          id: string;
          pace: number | null;
          quiz_version: number;
          setting: number | null;
          style: number | null;
          taken_at: string;
          trait_scores: NonNullable<Json>;
          type_code: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          adjusted?: boolean;
          answer_ids?: string[];
          answers?: NonNullable<Json>;
          badge_id?: string | null;
          company?: number | null;
          id?: string;
          pace?: number | null;
          quiz_version?: number;
          setting?: number | null;
          style?: number | null;
          taken_at?: string;
          trait_scores: NonNullable<Json>;
          type_code?: string | null;
          user_id: string;
        };
        Update: {
          adjusted?: boolean;
          answer_ids?: string[];
          answers?: NonNullable<Json>;
          badge_id?: string | null;
          company?: number | null;
          id?: string;
          pace?: number | null;
          quiz_version?: number;
          setting?: number | null;
          style?: number | null;
          taken_at?: string;
          trait_scores?: NonNullable<Json>;
          type_code?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_results_badge_id_fkey";
            columns: ["badge_id"];
            isOneToOne: false;
            referencedRelation: "badges";
            referencedColumns: ["id"];
          },
        ];
      };
      refunds: {
        Row: {
          amount: number;
          business_id: string | null;
          created_at: string;
          currency: string;
          id: string;
          payment_id: string;
          processed_at: string | null;
          provider_refund_ref: string | null;
          reason: string | null;
          requested_by: string | null;
          status: Database["public"]["Enums"]["refund_status"];
          to_wallet: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          business_id?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          payment_id: string;
          processed_at?: string | null;
          provider_refund_ref?: string | null;
          reason?: string | null;
          requested_by?: string | null;
          status?: Database["public"]["Enums"]["refund_status"];
          to_wallet?: boolean;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          business_id?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          payment_id?: string;
          processed_at?: string | null;
          provider_refund_ref?: string | null;
          reason?: string | null;
          requested_by?: string | null;
          status?: Database["public"]["Enums"]["refund_status"];
          to_wallet?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "refunds_business_id_payment_id_fkey";
            columns: ["business_id", "payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "refunds_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          author_id: string;
          body: string | null;
          booking_id: string;
          business_id: string;
          business_reply: string | null;
          created_at: string;
          id: string;
          listing_id: string;
          photos: string[];
          rating: number;
          replied_at: string | null;
          replied_by: string | null;
          staff_id: string | null;
          status: Database["public"]["Enums"]["review_status"];
          tags: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body?: string | null;
          booking_id: string;
          business_id: string;
          business_reply?: string | null;
          created_at?: string;
          id?: string;
          listing_id: string;
          photos?: string[];
          rating: number;
          replied_at?: string | null;
          replied_by?: string | null;
          staff_id?: string | null;
          status?: Database["public"]["Enums"]["review_status"];
          tags?: string[];
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string | null;
          booking_id?: string;
          business_id?: string;
          business_reply?: string | null;
          created_at?: string;
          id?: string;
          listing_id?: string;
          photos?: string[];
          rating?: number;
          replied_at?: string | null;
          replied_by?: string | null;
          staff_id?: string | null;
          status?: Database["public"]["Enums"]["review_status"];
          tags?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_business_id_booking_id_fkey";
            columns: ["business_id", "booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "reviews_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "reviews_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      saved_coupons: {
        Row: {
          coupon_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          coupon_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          coupon_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_coupons_coupon_id_fkey";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_payment_methods: {
        Row: {
          brand: string | null;
          created_at: string;
          exp_month: number | null;
          exp_year: number | null;
          holder_name: string | null;
          id: string;
          is_default: boolean;
          last4: string;
          method: string;
          provider: string | null;
          provider_token: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          brand?: string | null;
          created_at?: string;
          exp_month?: number | null;
          exp_year?: number | null;
          holder_name?: string | null;
          id?: string;
          is_default?: boolean;
          last4: string;
          method: string;
          provider?: string | null;
          provider_token?: string | null;
          user_id: string;
        };
        Update: {
          brand?: string | null;
          created_at?: string;
          exp_month?: number | null;
          exp_year?: number | null;
          holder_name?: string | null;
          id?: string;
          is_default?: boolean;
          last4?: string;
          method?: string;
          provider?: string | null;
          provider_token?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      slots: {
        Row: {
          business_id: string;
          capacity: number;
          created_at: string;
          ends_at: string;
          external_ref: string | null;
          id: string;
          listing_id: string;
          rule_id: string | null;
          seats_booked: number;
          staff_id: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["slot_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          capacity: number;
          created_at?: string;
          ends_at: string;
          external_ref?: string | null;
          id?: string;
          listing_id: string;
          rule_id?: string | null;
          seats_booked?: number;
          staff_id?: string | null;
          starts_at: string;
          status?: Database["public"]["Enums"]["slot_status"];
          updated_at?: string;
        };
        Update: {
          business_id?: string;
          capacity?: number;
          created_at?: string;
          ends_at?: string;
          external_ref?: string | null;
          id?: string;
          listing_id?: string;
          rule_id?: string | null;
          seats_booked?: number;
          staff_id?: string | null;
          starts_at?: string;
          status?: Database["public"]["Enums"]["slot_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "slots_business_id_listing_id_fkey";
            columns: ["business_id", "listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "slots_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "slots_rule_id_fkey";
            columns: ["rule_id"];
            isOneToOne: false;
            referencedRelation: "availability_rules";
            referencedColumns: ["id"];
          },
        ];
      };
      staff_members: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          business_id: string;
          cover_url: string | null;
          created_at: string;
          display_name: string;
          external_ref: string | null;
          id: string;
          is_active: boolean;
          is_bookable: boolean;
          is_host: boolean;
          languages: string[];
          rating_avg: number;
          rating_count: number;
          title: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          business_id: string;
          cover_url?: string | null;
          created_at?: string;
          display_name: string;
          external_ref?: string | null;
          id?: string;
          is_active?: boolean;
          is_bookable?: boolean;
          is_host?: boolean;
          languages?: string[];
          rating_avg?: number;
          rating_count?: number;
          title?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          business_id?: string;
          cover_url?: string | null;
          created_at?: string;
          display_name?: string;
          external_ref?: string | null;
          id?: string;
          is_active?: boolean;
          is_bookable?: boolean;
          is_host?: boolean;
          languages?: string[];
          rating_avg?: number;
          rating_count?: number;
          title?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "staff_members_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      staff_schedules: {
        Row: {
          business_id: string;
          created_at: string;
          end_time: string;
          id: string;
          location_id: string | null;
          staff_id: string;
          start_time: string;
          valid_from: string | null;
          valid_until: string | null;
          weekday: number;
        };
        ComputedFields: never;
        Insert: {
          business_id: string;
          created_at?: string;
          end_time: string;
          id?: string;
          location_id?: string | null;
          staff_id: string;
          start_time: string;
          valid_from?: string | null;
          valid_until?: string | null;
          weekday: number;
        };
        Update: {
          business_id?: string;
          created_at?: string;
          end_time?: string;
          id?: string;
          location_id?: string | null;
          staff_id?: string;
          start_time?: string;
          valid_from?: string | null;
          valid_until?: string | null;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "staff_schedules_business_id_location_id_fkey";
            columns: ["business_id", "location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["business_id", "id"];
          },
          {
            foreignKeyName: "staff_schedules_business_id_staff_id_fkey";
            columns: ["business_id", "staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["business_id", "id"];
          },
        ];
      };
      support_messages: {
        Row: {
          attachments: NonNullable<Json>;
          body: string;
          created_at: string;
          id: string;
          is_staff_reply: boolean;
          sender_id: string | null;
          ticket_id: string;
        };
        ComputedFields: never;
        Insert: {
          attachments?: NonNullable<Json>;
          body: string;
          created_at?: string;
          id?: string;
          is_staff_reply?: boolean;
          sender_id?: string | null;
          ticket_id: string;
        };
        Update: {
          attachments?: NonNullable<Json>;
          body?: string;
          created_at?: string;
          id?: string;
          is_staff_reply?: boolean;
          sender_id?: string | null;
          ticket_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "support_tickets";
            referencedColumns: ["id"];
          },
        ];
      };
      support_tickets: {
        Row: {
          assigned_to: string | null;
          booking_id: string | null;
          business_id: string | null;
          created_at: string;
          id: string;
          status: Database["public"]["Enums"]["support_status"];
          subject: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_to?: string | null;
          booking_id?: string | null;
          business_id?: string | null;
          created_at?: string;
          id?: string;
          status?: Database["public"]["Enums"]["support_status"];
          subject: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          assigned_to?: string | null;
          booking_id?: string | null;
          business_id?: string | null;
          created_at?: string;
          id?: string;
          status?: Database["public"]["Enums"]["support_status"];
          subject?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_tickets_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "support_tickets_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      tags: {
        Row: {
          id: string;
          interest_group: string | null;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          interest_group?: string | null;
          name: string;
          slug: string;
        };
        Update: {
          id?: string;
          interest_group?: string | null;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      trip_packing_ticks: {
        Row: {
          created_at: string;
          group_id: string;
          item: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          group_id: string;
          item: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          group_id?: string;
          item?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "trip_packing_ticks_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "trip_packing_ticks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      trip_updates: {
        Row: {
          author_id: string | null;
          body: string;
          created_at: string;
          group_id: string;
          id: string;
          pinned: boolean;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          created_at?: string;
          group_id: string;
          id?: string;
          pinned?: boolean;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          group_id?: string;
          id?: string;
          pinned?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "trip_updates_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "trip_updates_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      user_badges: {
        Row: {
          awarded_at: string;
          badge_id: string;
          source: Database["public"]["Enums"]["badge_source"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          awarded_at?: string;
          badge_id: string;
          source: Database["public"]["Enums"]["badge_source"];
          user_id: string;
        };
        Update: {
          awarded_at?: string;
          badge_id?: string;
          source?: Database["public"]["Enums"]["badge_source"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey";
            columns: ["badge_id"];
            isOneToOne: false;
            referencedRelation: "badges";
            referencedColumns: ["id"];
          },
        ];
      };
      wallet_transactions: {
        Row: {
          amount: number;
          booking_id: string | null;
          created_at: string;
          currency: string;
          description: string | null;
          id: string;
          refund_id: string | null;
          type: Database["public"]["Enums"]["wallet_transaction_type"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          booking_id?: string | null;
          created_at?: string;
          currency?: string;
          description?: string | null;
          id?: string;
          refund_id?: string | null;
          type: Database["public"]["Enums"]["wallet_transaction_type"];
          user_id: string;
        };
        Update: {
          amount?: number;
          booking_id?: string | null;
          created_at?: string;
          currency?: string;
          description?: string | null;
          id?: string;
          refund_id?: string | null;
          type?: Database["public"]["Enums"]["wallet_transaction_type"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wallet_transactions_refund_id_fkey";
            columns: ["refund_id"];
            isOneToOne: false;
            referencedRelation: "refunds";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      wallet_balances: {
        Row: {
          balance: number | null;
          currency: string;
          user_id: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      adjust_quiz_result: {
        Args: {
          p_company: number;
          p_pace: number;
          p_result_id: string;
          p_setting: number;
          p_style: number;
        };
        Returns: {
          adjusted: boolean;
          answer_ids: string[];
          answers: NonNullable<Json>;
          badge_id: string | null;
          company: number | null;
          id: string;
          pace: number | null;
          quiz_version: number;
          setting: number | null;
          style: number | null;
          taken_at: string;
          trait_scores: NonNullable<Json>;
          type_code: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "quiz_results";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      adventure_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      available_dates: {
        Args: { p_from: string; p_listing_id: string; p_to: string };
        Returns: string[];
      };
      book_trip_seats: {
        Args: {
          p_group_id?: string;
          p_idempotency_key?: string;
          p_notes?: string;
          p_payer_mode?: string;
          p_seats: number;
          p_slot_id: string;
        };
        Returns: Json;
      };
      business_commission_bps: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      business_inbox: {
        Args: {
          p_business_id: string;
          p_limit?: number;
          p_search?: string;
          p_since?: string;
          p_unread_only?: boolean;
        };
        Returns: {
          booking_id: string;
          conversation_id: string;
          guest_avatar_url: string;
          guest_city: string;
          guest_id: string;
          guest_name: string;
          last_message_at: string;
          last_message_body: string;
          last_message_has_attachment: boolean;
          listing_cover: string;
          listing_id: string;
          listing_title: string;
          unread: number;
        }[];
      };
      business_insights: {
        Args: { p_business_id: string; p_period?: string };
        Returns: Json;
      };
      business_is_open: {
        Args: { p_at?: string; p_business_id: string };
        Returns: boolean;
      };
      business_location_points: {
        Args: { p_business_id: string };
        Returns: {
          lat: number;
          lng: number;
          location_id: string;
        }[];
      };
      cancel_booking: {
        Args: { p_booking_id: string; p_reason?: string };
        Returns: {
          business_id: string;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          code: string;
          completed_at: string | null;
          confirmed_at: string | null;
          consumer_id: string;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          coupon_id: string | null;
          created_at: string;
          currency: string;
          discount_amount: number;
          during: unknown;
          ends_at: string;
          external_ref: string | null;
          fee_amount: number;
          group_id: string | null;
          guest_count: number;
          id: string;
          idempotency_key: string | null;
          is_private: boolean;
          listing_id: string;
          location_id: string | null;
          membership_id: string | null;
          notes: string | null;
          offer_discount_amount: number;
          offer_label: string | null;
          payer_mode: string | null;
          payment_status: Database["public"]["Enums"]["booking_payment_status"];
          slot_id: string | null;
          source: Database["public"]["Enums"]["booking_source"];
          staff_id: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
          subtotal_amount: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
          visit_address: string | null;
          visit_area: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_booking: {
        Args: {
          p_contact_phone?: string;
          p_coupon_code?: string;
          p_group_id?: string;
          p_guest_count?: number;
          p_idempotency_key?: string;
          p_items?: Json;
          p_listing_id: string;
          p_notes?: string;
          p_private?: boolean;
          p_slot_id?: string;
          p_source?: Database["public"]["Enums"]["booking_source"];
          p_staff_id?: string;
          p_starts_at?: string;
        };
        Returns: {
          business_id: string;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          code: string;
          completed_at: string | null;
          confirmed_at: string | null;
          consumer_id: string;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          coupon_id: string | null;
          created_at: string;
          currency: string;
          discount_amount: number;
          during: unknown;
          ends_at: string;
          external_ref: string | null;
          fee_amount: number;
          group_id: string | null;
          guest_count: number;
          id: string;
          idempotency_key: string | null;
          is_private: boolean;
          listing_id: string;
          location_id: string | null;
          membership_id: string | null;
          notes: string | null;
          offer_discount_amount: number;
          offer_label: string | null;
          payer_mode: string | null;
          payment_status: Database["public"]["Enums"]["booking_payment_status"];
          slot_id: string | null;
          source: Database["public"]["Enums"]["booking_source"];
          staff_id: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
          subtotal_amount: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
          visit_address: string | null;
          visit_area: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_bookings: {
        Args: {
          p_bookings: Json;
          p_contact_phone?: string;
          p_coupon_code?: string;
          p_idempotency_key?: string;
          p_notes?: string;
          p_source?: Database["public"]["Enums"]["booking_source"];
          p_visit_address?: string;
          p_visit_area?: string;
        };
        Returns: {
          business_id: string;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          code: string;
          completed_at: string | null;
          confirmed_at: string | null;
          consumer_id: string;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          coupon_id: string | null;
          created_at: string;
          currency: string;
          discount_amount: number;
          during: unknown;
          ends_at: string;
          external_ref: string | null;
          fee_amount: number;
          group_id: string | null;
          guest_count: number;
          id: string;
          idempotency_key: string | null;
          is_private: boolean;
          listing_id: string;
          location_id: string | null;
          membership_id: string | null;
          notes: string | null;
          offer_discount_amount: number;
          offer_label: string | null;
          payer_mode: string | null;
          payment_status: Database["public"]["Enums"]["booking_payment_status"];
          slot_id: string | null;
          source: Database["public"]["Enums"]["booking_source"];
          staff_id: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
          subtotal_amount: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
          visit_address: string | null;
          visit_area: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      create_business: {
        Args: {
          p_address: string;
          p_category_id: string;
          p_city: string;
          p_country_code?: string;
          p_email?: string;
          p_kind: Database["public"]["Enums"]["business_kind"];
          p_name: string;
          p_phone?: string;
        };
        Returns: string;
      };
      create_business_api_key: {
        Args: { p_business_id: string; p_name: string; p_scopes?: string[] };
        Returns: {
          api_key: string;
          id: string;
          key_prefix: string;
        }[];
      };
      create_group_plan: {
        Args: {
          p_end_date?: string;
          p_group_id: string;
          p_kind: Database["public"]["Enums"]["group_plan_kind"];
          p_listing_ids?: string[];
          p_people?: string[];
          p_place?: string;
          p_split_equally?: boolean;
          p_start_date?: string;
          p_suggestion_id?: string;
          p_title: string;
          p_with_checklist?: boolean;
        };
        Returns: string;
      };
      create_listing_draft: {
        Args: {
          p_business_id: string;
          p_type: Database["public"]["Enums"]["listing_type"];
        };
        Returns: string;
      };
      decide_group_plan_option: {
        Args: { p_option_id: string; p_plan_id: string };
        Returns: undefined;
      };
      decide_group_suggestion: {
        Args: {
          p_status: Database["public"]["Enums"]["group_suggestion_status"];
          p_suggestion_id: string;
        };
        Returns: undefined;
      };
      discover_groups: {
        Args: {
          p_city?: string;
          p_limit?: number;
          p_query?: string;
          p_tag?: string;
          p_women_only?: boolean;
        };
        Returns: {
          cover_url: string;
          description: string;
          destination_city: string;
          faces: Json;
          id: string;
          member_count: number;
          my_status: Database["public"]["Enums"]["group_member_status"];
          name: string;
          requires_approval: boolean;
          type: Database["public"]["Enums"]["group_type"];
          verified_only: boolean;
          women_only: boolean;
        }[];
      };
      discover_providers: {
        Args: {
          p_category_slugs?: string[];
          p_city?: string;
          p_lat?: number;
          p_limit?: number;
          p_lng?: number;
          p_open_now?: boolean;
          p_sort?: string;
          p_types?: Database["public"]["Enums"]["provider_type"][];
        };
        Returns: {
          area: string;
          booking_count: number;
          category_name: string;
          city: string;
          comes_to_you: boolean;
          cover_url: string;
          currency: string;
          distance_km: number;
          from_price: number;
          id: string;
          is_verified: boolean;
          logo_url: string;
          name: string;
          open_now: boolean;
          provider_type: Database["public"]["Enums"]["provider_type"];
          rating_avg: number;
          rating_count: number;
          slug: string;
          tagline: string;
        }[];
      };
      duplicate_listing: { Args: { p_listing_id: string }; Returns: string };
      email_sign_in_method: { Args: { p_email: string }; Returns: string };
      explore_businesses: {
        Args: {
          p_category_slugs?: string[];
          p_limit?: number;
          p_max_lat: number;
          p_max_lng: number;
          p_min_lat: number;
          p_min_lng: number;
          p_min_rating?: number;
          p_query?: string;
          p_user_lat?: number;
          p_user_lng?: number;
        };
        Returns: {
          affinity: number;
          area: string;
          category_name: string;
          category_slugs: string[];
          city: string;
          cover_url: string;
          currency: string;
          distance_km: number;
          from_price: number;
          id: string;
          lat: number;
          lng: number;
          logo_url: string;
          name: string;
          rating_avg: number;
          rating_count: number;
          slug: string;
        }[];
      };
      explore_listings: {
        Args: {
          p_category_ids?: string[];
          p_limit?: number;
          p_max_lat: number;
          p_max_lng: number;
          p_max_price?: number;
          p_min_lat: number;
          p_min_lng: number;
          p_min_price?: number;
          p_min_rating?: number;
          p_query?: string;
          p_user_lat?: number;
          p_user_lng?: number;
        };
        Returns: {
          distance_km: number;
          lat: number;
          listing_id: string;
          lng: number;
        }[];
      };
      find_matching_groups: {
        Args: {
          p_city?: string;
          p_end?: string;
          p_limit?: number;
          p_start?: string;
        };
        Returns: {
          cover_url: string | null;
          created_at: string;
          description: string | null;
          destination_city: string | null;
          destination_geo: unknown;
          end_date: string | null;
          hide_phone: boolean;
          host_business_id: string | null;
          id: string;
          interest_tag_ids: string[];
          invite_code: string;
          invite_token: string;
          is_open_to_match: boolean;
          likes_visibility: Database["public"]["Enums"]["likes_visibility"];
          max_members: number;
          name: string;
          owner_id: string;
          requires_approval: boolean;
          sharing_enabled: boolean;
          start_date: string | null;
          trip_slot_id: string | null;
          type: Database["public"]["Enums"]["group_type"] | null;
          updated_at: string;
          verified_only: boolean;
          visibility: Database["public"]["Enums"]["group_visibility"];
          women_only: boolean;
        }[];
        SetofOptions: {
          from: "*";
          to: "groups";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      find_people: {
        Args: { p_limit?: number; p_query: string };
        Returns: {
          avatar_url: string;
          display_name: string;
          id: string;
        }[];
      };
      get_available_times: {
        Args: {
          p_date: string;
          p_listing_id: string;
          p_option_id?: string;
          p_staff_id?: string;
        };
        Returns: {
          ends_at: string;
          staff_id: string;
          starts_at: string;
        }[];
      };
      get_taken_times: {
        Args: { p_date: string; p_listing_id: string; p_option_id?: string };
        Returns: {
          starts_at: string;
        }[];
      };
      group_invite_preview: {
        Args: { p_token: string };
        Returns: {
          cover_url: string;
          faces: Json;
          id: string;
          interest_tag_ids: string[];
          inviter_name: string;
          member_count: number;
          my_status: Database["public"]["Enums"]["group_member_status"];
          name: string;
          type: Database["public"]["Enums"]["group_type"];
          visibility: Database["public"]["Enums"]["group_visibility"];
        }[];
      };
      group_join_requests: {
        Args: { p_group_id: string };
        Returns: {
          avatar_url: string;
          badge_name: string;
          completed_bookings: number;
          display_name: string;
          match_percent: number;
          requested_at: string;
          user_id: string;
          verified: boolean;
        }[];
      };
      group_matches: {
        Args: { p_group_id: string; p_limit?: number };
        Returns: {
          cover_url: string;
          description: string;
          destination_city: string;
          id: string;
          member_count: number;
          name: string;
          request_status: Database["public"]["Enums"]["match_request_status"];
          shared_badges: number;
        }[];
      };
      group_member_phones: {
        Args: { p_group_id: string };
        Returns: {
          phone: string;
          user_id: string;
        }[];
      };
      group_personality: {
        Args: { p_group_id: string };
        Returns: {
          company: number;
          pace: number;
          setting: number;
          style: number;
          taken_at: string;
          type_code: string;
          user_id: string;
        }[];
      };
      group_picks: {
        Args: { p_group_id: string; p_limit?: number };
        Returns: {
          fits: number;
          listing_id: string;
          members: number;
          score: number;
        }[];
      };
      group_recommendations: {
        Args: { p_group_id: string; p_limit?: number };
        Returns: {
          listing_id: string;
          score: number;
        }[];
      };
      group_trips: {
        Args: {
          p_city?: string;
          p_limit?: number;
          p_max_price?: number;
          p_tag?: string;
          p_this_month?: boolean;
        };
        Returns: {
          business_id: string;
          business_name: string;
          business_slug: string;
          capacity: number;
          city: string;
          cover_url: string;
          currency: string;
          duration_minutes: number;
          id: string;
          next_ends_at: string;
          next_starts_at: string;
          price_amount: number;
          price_unit: Database["public"]["Enums"]["price_unit"];
          provider_type: Database["public"]["Enums"]["provider_type"];
          rating_avg: number;
          rating_count: number;
          seats_left: number;
          slot_id: string;
          slug: string;
          title: string;
        }[];
      };
      join_group_by_invite: {
        Args: { p_interest_tag_ids?: string[]; p_token: string };
        Returns: string;
      };
      join_public_group: {
        Args: { p_group_id: string; p_interest_tag_ids?: string[] };
        Returns: Database["public"]["Enums"]["group_member_status"];
      };
      just_for_you: {
        Args: { p_city?: string; p_kind?: string; p_limit?: number };
        Returns: {
          affinity: number;
          area: string;
          business_id: string;
          business_name: string;
          business_slug: string;
          city: string;
          cover_url: string;
          currency: string;
          duration_minutes: number;
          has_badge: boolean;
          id: string;
          price_amount: number;
          price_unit: Database["public"]["Enums"]["price_unit"];
          provider_type: Database["public"]["Enums"]["provider_type"];
          rating_avg: number;
          rating_count: number;
          slug: string;
          title: string;
          type: Database["public"]["Enums"]["listing_type"];
        }[];
      };
      link_group_plan_booking: {
        Args: { p_booking_id: string; p_plan_id: string };
        Returns: string;
      };
      listing_distances: {
        Args: { p_lat: number; p_listing_ids: string[]; p_lng: number };
        Returns: {
          distance_km: number;
          listing_id: string;
        }[];
      };
      listing_missing: { Args: { p_listing_id: string }; Returns: string[] };
      listing_point: {
        Args: { p_listing_id: string };
        Returns: {
          from_meeting_point: boolean;
          lat: number;
          lng: number;
        }[];
      };
      listing_stats: { Args: { p_listing_id: string }; Returns: Json };
      my_business_unread: {
        Args: Record<PropertyKey, never>;
        Returns: {
          business_id: string;
          conversation_id: string;
          last_message_at: string;
          unread: number;
        }[];
      };
      my_group_people: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          display_name: string;
          group_names: string[];
          id: string;
        }[];
      };
      my_trip_groups: {
        Args: Record<PropertyKey, never>;
        Returns: {
          business_name: string;
          cover_url: string;
          ends_at: string;
          group_id: string;
          listing_id: string;
          slot_id: string;
          starts_at: string;
          title: string;
          travellers: number;
        }[];
      };
      pay_group_plan_share: {
        Args: {
          p_plan_id: string;
          p_provider?: string;
          p_provider_ref?: string;
          p_user_id?: string;
        };
        Returns: undefined;
      };
      quote_booking: {
        Args: {
          p_coupon_code?: string;
          p_guest_count?: number;
          p_items?: Json;
          p_listing_id: string;
          p_private?: boolean;
          p_starts_at?: string;
        };
        Returns: Json;
      };
      recommended_listings: {
        Args: { p_city?: string; p_limit?: number };
        Returns: {
          accepting_bookings: boolean;
          activity_level: string | null;
          address_line1: string | null;
          booking_count: number;
          booking_cutoff_minutes: number;
          booking_mode: Database["public"]["Enums"]["booking_mode"];
          buffer_minutes: number;
          business_id: string;
          cancellation_policy: Database["public"]["Enums"]["cancellation_policy"];
          category_id: string | null;
          city: string;
          comes_to_you: boolean | null;
          created_at: string;
          cuisine: string | null;
          currency: string;
          description: string | null;
          duration_minutes: number;
          early_bird_days: number | null;
          early_bird_percent: number | null;
          excludes: string[];
          external_ref: string | null;
          group_discount_min_guests: number | null;
          group_discount_percent: number | null;
          highlights: string[];
          id: string;
          includes: string[];
          instant_book: boolean;
          is_group_trip: boolean;
          languages: string[];
          location_id: string | null;
          max_guests: number;
          meeting_point: unknown;
          meeting_point_notes: string | null;
          min_age: number | null;
          min_guests: number;
          pets_allowed: boolean;
          popularity_score: number;
          postal_code: string | null;
          price_amount: number;
          price_unit: Database["public"]["Enums"]["price_unit"];
          private_max_guests: number;
          private_price_amount: number | null;
          province: string | null;
          published_at: string | null;
          rating_avg: number;
          rating_count: number;
          search_vector: unknown;
          skill_level: string | null;
          slot_interval_minutes: number;
          slug: string;
          status: Database["public"]["Enums"]["listing_status"];
          submitted_at: string | null;
          summary: string | null;
          title: string;
          type: Database["public"]["Enums"]["listing_type"];
          updated_at: string;
          what_to_bring: string[];
          wizard_step: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "listings";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      record_listing_view: {
        Args: {
          p_business_id?: string;
          p_listing_id?: string;
          p_session_key?: string;
          p_source?: string;
        };
        Returns: boolean;
      };
      reply_to_review: {
        Args: { p_reply: string; p_review_id: string };
        Returns: {
          author_id: string;
          body: string | null;
          booking_id: string;
          business_id: string;
          business_reply: string | null;
          created_at: string;
          id: string;
          listing_id: string;
          photos: string[];
          rating: number;
          replied_at: string | null;
          replied_by: string | null;
          staff_id: string | null;
          status: Database["public"]["Enums"]["review_status"];
          tags: string[];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "reviews";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reviewable_bookings: {
        Args: { p_business_id: string };
        Returns: {
          booking_id: string;
          listing_id: string;
          listing_title: string;
          starts_at: string;
        }[];
      };
      save_quiz_result: {
        Args: {
          p_answers?: Json;
          p_company: number;
          p_pace: number;
          p_setting: number;
          p_style: number;
        };
        Returns: {
          adjusted: boolean;
          answer_ids: string[];
          answers: NonNullable<Json>;
          badge_id: string | null;
          company: number | null;
          id: string;
          pace: number | null;
          quiz_version: number;
          setting: number | null;
          style: number | null;
          taken_at: string;
          trait_scores: NonNullable<Json>;
          type_code: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "quiz_results";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      services_near_you: {
        Args: {
          p_city?: string;
          p_lat?: number;
          p_limit?: number;
          p_lng?: number;
        };
        Returns: {
          affinity: number;
          area: string;
          category_name: string;
          category_slugs: string[];
          city: string;
          cover_url: string;
          currency: string;
          distance_km: number;
          from_price: number;
          id: string;
          logo_url: string;
          name: string;
          rating_avg: number;
          rating_count: number;
          slug: string;
        }[];
      };
      set_default_payment_method: {
        Args: { p_id: string };
        Returns: undefined;
      };
      set_group_plan_split: {
        Args: { p_amounts?: Json; p_mode: string; p_plan_id: string };
        Returns: undefined;
      };
      set_group_plan_status: {
        Args: {
          p_plan_id: string;
          p_status: Database["public"]["Enums"]["group_plan_status"];
        };
        Returns: undefined;
      };
      start_business_conversation: {
        Args: { p_booking_id?: string; p_business_id: string };
        Returns: {
          booking_id: string | null;
          business_id: string | null;
          created_at: string;
          created_by: string | null;
          group_id: string | null;
          id: string;
          last_message_at: string | null;
          type: Database["public"]["Enums"]["conversation_type"];
        };
        SetofOptions: {
          from: "*";
          to: "conversations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      start_direct_conversation: {
        Args: { p_user_id: string };
        Returns: {
          booking_id: string | null;
          business_id: string | null;
          created_at: string;
          created_by: string | null;
          group_id: string | null;
          id: string;
          last_message_at: string | null;
          type: Database["public"]["Enums"]["conversation_type"];
        };
        SetofOptions: {
          from: "*";
          to: "conversations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      start_group_poll: {
        Args: { p_group_id: string; p_options: string[]; p_question: string };
        Returns: string;
      };
      start_guest_conversation: {
        Args: { p_booking_id: string };
        Returns: {
          booking_id: string | null;
          business_id: string | null;
          created_at: string;
          created_by: string | null;
          group_id: string | null;
          id: string;
          last_message_at: string | null;
          type: Database["public"]["Enums"]["conversation_type"];
        };
        SetofOptions: {
          from: "*";
          to: "conversations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      submit_listing: {
        Args: { p_listing_id: string };
        Returns: {
          accepting_bookings: boolean;
          activity_level: string | null;
          address_line1: string | null;
          booking_count: number;
          booking_cutoff_minutes: number;
          booking_mode: Database["public"]["Enums"]["booking_mode"];
          buffer_minutes: number;
          business_id: string;
          cancellation_policy: Database["public"]["Enums"]["cancellation_policy"];
          category_id: string | null;
          city: string;
          comes_to_you: boolean | null;
          created_at: string;
          cuisine: string | null;
          currency: string;
          description: string | null;
          duration_minutes: number;
          early_bird_days: number | null;
          early_bird_percent: number | null;
          excludes: string[];
          external_ref: string | null;
          group_discount_min_guests: number | null;
          group_discount_percent: number | null;
          highlights: string[];
          id: string;
          includes: string[];
          instant_book: boolean;
          is_group_trip: boolean;
          languages: string[];
          location_id: string | null;
          max_guests: number;
          meeting_point: unknown;
          meeting_point_notes: string | null;
          min_age: number | null;
          min_guests: number;
          pets_allowed: boolean;
          popularity_score: number;
          postal_code: string | null;
          price_amount: number;
          price_unit: Database["public"]["Enums"]["price_unit"];
          private_max_guests: number;
          private_price_amount: number | null;
          province: string | null;
          published_at: string | null;
          rating_avg: number;
          rating_count: number;
          search_vector: unknown;
          skill_level: string | null;
          slot_interval_minutes: number;
          slug: string;
          status: Database["public"]["Enums"]["listing_status"];
          submitted_at: string | null;
          summary: string | null;
          title: string;
          type: Database["public"]["Enums"]["listing_type"];
          updated_at: string;
          what_to_bring: string[];
          wizard_step: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "listings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      trip_departures: { Args: { p_listing_id: string }; Returns: Json };
      update_booking_status: {
        Args: {
          p_booking_id: string;
          p_reason?: string;
          p_status: Database["public"]["Enums"]["booking_status"];
        };
        Returns: {
          business_id: string;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          code: string;
          completed_at: string | null;
          confirmed_at: string | null;
          consumer_id: string;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          coupon_id: string | null;
          created_at: string;
          currency: string;
          discount_amount: number;
          during: unknown;
          ends_at: string;
          external_ref: string | null;
          fee_amount: number;
          group_id: string | null;
          guest_count: number;
          id: string;
          idempotency_key: string | null;
          is_private: boolean;
          listing_id: string;
          location_id: string | null;
          membership_id: string | null;
          notes: string | null;
          offer_discount_amount: number;
          offer_label: string | null;
          payer_mode: string | null;
          payment_status: Database["public"]["Enums"]["booking_payment_status"];
          slot_id: string | null;
          source: Database["public"]["Enums"]["booking_source"];
          staff_id: string | null;
          starts_at: string;
          status: Database["public"]["Enums"]["booking_status"];
          subtotal_amount: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
          visit_address: string | null;
          visit_area: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      badge_kind: "personality" | "achievement";
      badge_source: "quiz" | "achievement" | "admin";
      booking_mode: "slot" | "appointment";
      booking_payment_status:
        | "unpaid"
        | "partially_paid"
        | "paid"
        | "partially_refunded"
        | "refunded";
      booking_source: "app" | "web" | "portal" | "pos";
      booking_status:
        | "pending"
        | "confirmed"
        | "completed"
        | "cancelled_by_consumer"
        | "cancelled_by_business"
        | "no_show";
      business_kind: "host" | "operator" | "venue";
      business_role: "owner" | "manager" | "staff";
      business_status: "draft" | "pending_review" | "active" | "suspended";
      cancellation_policy:
        "flexible" | "moderate" | "strict" | "non_refundable";
      category_kind: "experience" | "service";
      conversation_type: "direct" | "business" | "group";
      device_platform: "ios" | "android" | "web";
      discount_type: "percent" | "fixed";
      exception_scope: "business" | "listing" | "staff";
      group_member_status: "invited" | "requested" | "active" | "left";
      group_plan_kind: "trip" | "dinner" | "event" | "outing";
      group_plan_status: "planning" | "booked" | "completed" | "cancelled";
      group_role: "owner" | "admin" | "member";
      group_suggestion_status: "open" | "decided" | "dropped";
      group_type:
        "trip_crew" | "family" | "friends" | "wedding" | "fitness" | "study";
      group_visibility: "private" | "public";
      legal_document_type: "terms" | "privacy" | "cancellation" | "host_terms";
      likes_visibility: "everyone" | "only_me";
      listing_status: "draft" | "pending_review" | "published" | "archived";
      listing_type: "experience" | "service";
      match_request_status: "pending" | "accepted" | "declined";
      member_status: "invited" | "active";
      membership_interval: "month" | "year" | "one_time";
      membership_status: "active" | "past_due" | "cancelled" | "expired";
      payment_status: "pending" | "succeeded" | "failed" | "cancelled";
      payout_model: "direct" | "platform_collect";
      payout_status: "pending" | "processing" | "paid" | "failed";
      price_unit: "per_person" | "per_booking";
      provider_type: "shop" | "solo_pro" | "tour_company";
      quiz_question_kind:
        "photo_list" | "emoji_list" | "glass" | "seat" | "slider";
      recommendation_status: "new" | "reviewed" | "onboarded" | "rejected";
      refund_status: "pending" | "succeeded" | "failed";
      review_status: "published" | "hidden" | "flagged";
      slot_status: "open" | "full" | "cancelled";
      support_status: "open" | "pending" | "resolved" | "closed";
      wallet_transaction_type:
        "credit" | "debit" | "refund_credit" | "promo" | "adjustment";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      badge_kind: ["personality", "achievement"],
      badge_source: ["quiz", "achievement", "admin"],
      booking_mode: ["slot", "appointment"],
      booking_payment_status: [
        "unpaid",
        "partially_paid",
        "paid",
        "partially_refunded",
        "refunded",
      ],
      booking_source: ["app", "web", "portal", "pos"],
      booking_status: [
        "pending",
        "confirmed",
        "completed",
        "cancelled_by_consumer",
        "cancelled_by_business",
        "no_show",
      ],
      business_kind: ["host", "operator", "venue"],
      business_role: ["owner", "manager", "staff"],
      business_status: ["draft", "pending_review", "active", "suspended"],
      cancellation_policy: ["flexible", "moderate", "strict", "non_refundable"],
      category_kind: ["experience", "service"],
      conversation_type: ["direct", "business", "group"],
      device_platform: ["ios", "android", "web"],
      discount_type: ["percent", "fixed"],
      exception_scope: ["business", "listing", "staff"],
      group_member_status: ["invited", "requested", "active", "left"],
      group_plan_kind: ["trip", "dinner", "event", "outing"],
      group_plan_status: ["planning", "booked", "completed", "cancelled"],
      group_role: ["owner", "admin", "member"],
      group_suggestion_status: ["open", "decided", "dropped"],
      group_type: [
        "trip_crew",
        "family",
        "friends",
        "wedding",
        "fitness",
        "study",
      ],
      group_visibility: ["private", "public"],
      legal_document_type: ["terms", "privacy", "cancellation", "host_terms"],
      likes_visibility: ["everyone", "only_me"],
      listing_status: ["draft", "pending_review", "published", "archived"],
      listing_type: ["experience", "service"],
      match_request_status: ["pending", "accepted", "declined"],
      member_status: ["invited", "active"],
      membership_interval: ["month", "year", "one_time"],
      membership_status: ["active", "past_due", "cancelled", "expired"],
      payment_status: ["pending", "succeeded", "failed", "cancelled"],
      payout_model: ["direct", "platform_collect"],
      payout_status: ["pending", "processing", "paid", "failed"],
      price_unit: ["per_person", "per_booking"],
      provider_type: ["shop", "solo_pro", "tour_company"],
      quiz_question_kind: [
        "photo_list",
        "emoji_list",
        "glass",
        "seat",
        "slider",
      ],
      recommendation_status: ["new", "reviewed", "onboarded", "rejected"],
      refund_status: ["pending", "succeeded", "failed"],
      review_status: ["published", "hidden", "flagged"],
      slot_status: ["open", "full", "cancelled"],
      support_status: ["open", "pending", "resolved", "closed"],
      wallet_transaction_type: [
        "credit",
        "debit",
        "refund_credit",
        "promo",
        "adjustment",
      ],
    },
  },
} as const;
