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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      access_events: {
        Row: {
          actor: string
          api_key_id: string | null
          country: string
          created_at: string
          id: string
          method: string
          path: string
          referer: string
          surface: string
          tier: string
          user_agent: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string
          api_key_id?: string | null
          country?: string
          created_at?: string
          id?: string
          method?: string
          path: string
          referer?: string
          surface: string
          tier?: string
          user_agent?: string
          user_id?: string | null
        }
        Update: {
          actor?: string
          api_key_id?: string | null
          country?: string
          created_at?: string
          id?: string
          method?: string
          path?: string
          referer?: string
          surface?: string
          tier?: string
          user_agent?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "access_events_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          agent_label: string
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          kind: string
          last_used_at: string | null
          name: string
          origin: string
          owner_email: string | null
          revoked_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          agent_label?: string
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          kind?: string
          last_used_at?: string | null
          name?: string
          origin?: string
          owner_email?: string | null
          revoked_at?: string | null
          user_id?: string | null
        }
        Update: {
          agent_label?: string
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          kind?: string
          last_used_at?: string | null
          name?: string
          origin?: string
          owner_email?: string | null
          revoked_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      api_usage: {
        Row: {
          actor: string
          calls: number
          day: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor: string
          calls?: number
          day?: string
          id?: string
        }
        Update: {
          actor?: string
          calls?: number
          day?: string
          id?: string
        }
        Relationships: []
      }
      entries: {
        Row: {
          auth_mode: string
          auth_params: NonNullable<Json>
          avg_latency_ms: number | null
          capabilities: string[]
          capability_checked_at: string | null
          capability_detail: string
          capability_ok: boolean | null
          category: Database["public"]["Enums"]["entry_category"]
          checks_ok: number
          checks_total: number
          consecutive_failures: number
          created_at: string
          data_checked_at: string | null
          data_detail: string | null
          data_ok: boolean | null
          description: string
          discovered_tools: string[]
          docs_url: string | null
          down_since: string | null
          endpoint: string
          featured: boolean
          health_checked_at: string | null
          health_latency_ms: number | null
          health_ok: boolean | null
          health_status_code: number | null
          id: string
          input_format: string
          invocation_example: string
          mcp_protocol_version: string | null
          name: string
          output_format: string
          pricing: string
          probe_url: string | null
          rate_limit: string
          reports_count: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          schema_checked_at: string | null
          schema_detail: string | null
          schema_ok: boolean | null
          slug: string
          source: string
          status: Database["public"]["Enums"]["entry_status"]
          submitted_by: string | null
          submitted_by_actor: string | null
          summary: string
          tags: string[]
          tool_schema_changed_at: string | null
          tool_schema_changes: string[] | null
          tool_schema_state: Json | null
          tool_schema_subject: string | null
          tool_schemas: Json | null
          updated_at: string
          verified: boolean
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          auth_mode?: string
          auth_params?: NonNullable<Json>
          avg_latency_ms?: number | null
          capabilities?: string[]
          capability_checked_at?: string | null
          capability_detail?: string
          capability_ok?: boolean | null
          category: Database["public"]["Enums"]["entry_category"]
          checks_ok?: number
          checks_total?: number
          consecutive_failures?: number
          created_at?: string
          data_checked_at?: string | null
          data_detail?: string | null
          data_ok?: boolean | null
          description?: string
          discovered_tools?: string[]
          docs_url?: string | null
          down_since?: string | null
          endpoint: string
          featured?: boolean
          health_checked_at?: string | null
          health_latency_ms?: number | null
          health_ok?: boolean | null
          health_status_code?: number | null
          id?: string
          input_format?: string
          invocation_example?: string
          mcp_protocol_version?: string | null
          name: string
          output_format?: string
          pricing?: string
          probe_url?: string | null
          rate_limit?: string
          reports_count?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          schema_checked_at?: string | null
          schema_detail?: string | null
          schema_ok?: boolean | null
          slug: string
          source?: string
          status?: Database["public"]["Enums"]["entry_status"]
          submitted_by?: string | null
          submitted_by_actor?: string | null
          summary: string
          tags?: string[]
          tool_schema_changed_at?: string | null
          tool_schema_changes?: string[] | null
          tool_schema_state?: Json | null
          tool_schema_subject?: string | null
          tool_schemas?: Json | null
          updated_at?: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          auth_mode?: string
          auth_params?: NonNullable<Json>
          avg_latency_ms?: number | null
          capabilities?: string[]
          capability_checked_at?: string | null
          capability_detail?: string
          capability_ok?: boolean | null
          category?: Database["public"]["Enums"]["entry_category"]
          checks_ok?: number
          checks_total?: number
          consecutive_failures?: number
          created_at?: string
          data_checked_at?: string | null
          data_detail?: string | null
          data_ok?: boolean | null
          description?: string
          discovered_tools?: string[]
          docs_url?: string | null
          down_since?: string | null
          endpoint?: string
          featured?: boolean
          health_checked_at?: string | null
          health_latency_ms?: number | null
          health_ok?: boolean | null
          health_status_code?: number | null
          id?: string
          input_format?: string
          invocation_example?: string
          mcp_protocol_version?: string | null
          name?: string
          output_format?: string
          pricing?: string
          probe_url?: string | null
          rate_limit?: string
          reports_count?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          schema_checked_at?: string | null
          schema_detail?: string | null
          schema_ok?: boolean | null
          slug?: string
          source?: string
          status?: Database["public"]["Enums"]["entry_status"]
          submitted_by?: string | null
          submitted_by_actor?: string | null
          summary?: string
          tags?: string[]
          tool_schema_changed_at?: string | null
          tool_schema_changes?: string[] | null
          tool_schema_state?: Json | null
          tool_schema_subject?: string | null
          tool_schemas?: Json | null
          updated_at?: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      entry_alert_settings: {
        Row: {
          alert_data: boolean
          alert_outage: boolean
          alert_schema: boolean
          drop_percent: number
          email: string | null
          email_confirm_token: string | null
          email_confirmed_at: string | null
          entry_id: string
          last_state: string | null
          min_volume: number | null
          stale_hours: number
          updated_at: string
          webhook_secret: string
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          alert_data?: boolean
          alert_outage?: boolean
          alert_schema?: boolean
          drop_percent?: number
          email?: string | null
          email_confirm_token?: string | null
          email_confirmed_at?: string | null
          entry_id: string
          last_state?: string | null
          min_volume?: number | null
          stale_hours?: number
          updated_at?: string
          webhook_secret?: string
          webhook_url?: string | null
        }
        Update: {
          alert_data?: boolean
          alert_outage?: boolean
          alert_schema?: boolean
          drop_percent?: number
          email?: string | null
          email_confirm_token?: string | null
          email_confirmed_at?: string | null
          entry_id?: string
          last_state?: string | null
          min_volume?: number | null
          stale_hours?: number
          updated_at?: string
          webhook_secret?: string
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entry_alert_settings_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_alert_settings_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      entry_aliases: {
        Row: {
          created_at: string
          from_slug: string
          to_slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_slug: string
          to_slug: string
        }
        Update: {
          created_at?: string
          from_slug?: string
          to_slug?: string
        }
        Relationships: []
      }
      entry_appearances: {
        Row: {
          created_at: string
          entry_slug: string
          id: string
          rank: number
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_slug: string
          id?: string
          rank?: number
          source: string
        }
        Update: {
          created_at?: string
          entry_slug?: string
          id?: string
          rank?: number
          source?: string
        }
        Relationships: []
      }
      entry_votes: {
        Row: {
          created_at: string
          entry_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entry_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_votes_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_votes_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      error_events: {
        Row: {
          actor: string
          created_at: string
          detail: string
          id: string
          method: string
          path: string
          status_code: number
          surface: string
          tier: string
          user_agent: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          detail?: string
          id?: string
          method?: string
          path?: string
          status_code: number
          surface?: string
          tier?: string
          user_agent?: string
        }
        Update: {
          actor?: string
          created_at?: string
          detail?: string
          id?: string
          method?: string
          path?: string
          status_code?: number
          surface?: string
          tier?: string
          user_agent?: string
        }
        Relationships: []
      }
      health_checks: {
        Row: {
          checked_at: string
          entry_id: string
          error: string | null
          id: string
          latency_ms: number | null
          ok: boolean
          probe_kind: string
          status_code: number | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          entry_id: string
          error?: string | null
          id?: string
          latency_ms?: number | null
          ok: boolean
          probe_kind?: string
          status_code?: number | null
        }
        Update: {
          checked_at?: string
          entry_id?: string
          error?: string | null
          id?: string
          latency_ms?: number | null
          ok?: boolean
          probe_kind?: string
          status_code?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "health_checks_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_checks_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      health_receipt_nonces: {
        Row: {
          nonce_hash: string
          principal: string
          reserved_at: string
          retain_until: string
        }
        ComputedFields: never
        Insert: {
          nonce_hash: string
          principal: string
          reserved_at?: string
          retain_until?: string
        }
        Update: {
          nonce_hash?: string
          principal?: string
          reserved_at?: string
          retain_until?: string
        }
        Relationships: []
      }
      invocation_reports: {
        Row: {
          created_at: string
          entry_id: string | null
          error: string | null
          id: string
          latency_ms: number | null
          outcome: string
          reported_by: string | null
          slug: string
          source: string
          status_code: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id?: string | null
          error?: string | null
          id?: string
          latency_ms?: number | null
          outcome: string
          reported_by?: string | null
          slug: string
          source?: string
          status_code?: number | null
        }
        Update: {
          created_at?: string
          entry_id?: string | null
          error?: string | null
          id?: string
          latency_ms?: number | null
          outcome?: string
          reported_by?: string | null
          slug?: string
          source?: string
          status_code?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invocation_reports_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invocation_reports_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      need_signals: {
        Row: {
          category: string | null
          created_at: string
          id: string
          matched_count: number
          need: string
          source: string
          tokens: string[]
          top_slug: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          matched_count?: number
          need: string
          source?: string
          tokens?: string[]
          top_slug?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          matched_count?: number
          need?: string
          source?: string
          tokens?: string[]
          top_slug?: string | null
        }
        Relationships: []
      }
      ops_config: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      publisher_alerts: {
        Row: {
          entry_id: string
          id: string
          kind: string
          recipient: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          entry_id: string
          id?: string
          kind: string
          recipient?: string
          sent_at?: string
        }
        Update: {
          entry_id?: string
          id?: string
          kind?: string
          recipient?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "publisher_alerts_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publisher_alerts_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      rate_limit_events: {
        Row: {
          actor: string
          bucket: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor: string
          bucket: string
          created_at?: string
          id?: string
        }
        Update: {
          actor?: string
          bucket?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      report_credits: {
        Row: {
          actor: string
          day: string
          reports: number
        }
        ComputedFields: never
        Insert: {
          actor: string
          day?: string
          reports?: number
        }
        Update: {
          actor?: string
          day?: string
          reports?: number
        }
        Relationships: []
      }
      spam_blocks: {
        Row: {
          actor: string
          category: string
          created_at: string
          endpoint: string
          id: string
          name: string
          payload: NonNullable<Json>
          reasons: string[]
          score: number
          summary: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          category?: string
          created_at?: string
          endpoint?: string
          id?: string
          name?: string
          payload?: NonNullable<Json>
          reasons?: string[]
          score?: number
          summary?: string
        }
        Update: {
          actor?: string
          category?: string
          created_at?: string
          endpoint?: string
          id?: string
          name?: string
          payload?: NonNullable<Json>
          reasons?: string[]
          score?: number
          summary?: string
        }
        Relationships: []
      }
      submission_contacts: {
        Row: {
          confirm_token: string | null
          confirmed_at: string | null
          created_at: string
          email: string
          entry_id: string
          notified_at: string | null
          notified_decision: string | null
        }
        ComputedFields: never
        Insert: {
          confirm_token?: string | null
          confirmed_at?: string | null
          created_at?: string
          email: string
          entry_id: string
          notified_at?: string | null
          notified_decision?: string | null
        }
        Update: {
          confirm_token?: string | null
          confirmed_at?: string | null
          created_at?: string
          email?: string
          entry_id?: string
          notified_at?: string | null
          notified_decision?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "submission_contacts_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submission_contacts_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string
          paddle_subscription_id?: string
          price_id?: string
          product_id?: string
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tool_watches: {
        Row: {
          api_key_id: string | null
          confirm_token: string | null
          confirmed_at: string | null
          created_at: string
          email: string | null
          entry_id: string
          id: string
          last_notified_at: string | null
          last_state: string | null
          owner: string
          unsubscribe_token: string
          webhook_secret: string | null
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_id?: string | null
          confirm_token?: string | null
          confirmed_at?: string | null
          created_at?: string
          email?: string | null
          entry_id: string
          id?: string
          last_notified_at?: string | null
          last_state?: string | null
          owner: string
          unsubscribe_token?: string
          webhook_secret?: string | null
          webhook_url?: string | null
        }
        Update: {
          api_key_id?: string | null
          confirm_token?: string | null
          confirmed_at?: string | null
          created_at?: string
          email?: string | null
          entry_id?: string
          id?: string
          last_notified_at?: string | null
          last_state?: string | null
          owner?: string
          unsubscribe_token?: string
          webhook_secret?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tool_watches_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tool_watches_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tool_watches_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
      user_feedback: {
        Row: {
          comment: string | null
          contact: string | null
          context: string | null
          created_at: string
          id: string
          kind: string
          outcome: string | null
          source_hash: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          contact?: string | null
          context?: string | null
          created_at?: string
          id?: string
          kind: string
          outcome?: string | null
          source_hash?: string | null
        }
        Update: {
          comment?: string | null
          contact?: string | null
          context?: string | null
          created_at?: string
          id?: string
          kind?: string
          outcome?: string | null
          source_hash?: string | null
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
        ComputedFields: never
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
      watch_deliveries: {
        Row: {
          attempts: number
          audience: string
          channel: string
          created_at: string
          entry_id: string
          id: string
          last_error: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          secret: string | null
          sent_at: string | null
          status: string
          target: string
          watch_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          audience?: string
          channel: string
          created_at?: string
          entry_id: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload: NonNullable<Json>
          secret?: string | null
          sent_at?: string | null
          status?: string
          target: string
          watch_id?: string | null
        }
        Update: {
          attempts?: number
          audience?: string
          channel?: string
          created_at?: string
          entry_id?: string
          id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          secret?: string | null
          sent_at?: string | null
          status?: string
          target?: string
          watch_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "watch_deliveries_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "watch_deliveries_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entry_vote_counts"
            referencedColumns: ["entry_id"]
          },
        ]
      }
    }
    Views: {
      entry_vote_counts: {
        Row: {
          entry_id: string | null
          slug: string | null
          votes: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      consume_api_quota: {
        Args: { _actor: string; _limit: number }
        Returns: Json
      }
      consume_rate_limit: {
        Args: {
          _actor: string
          _bucket: string
          _limit: number
          _window_seconds: number
        }
        Returns: boolean
      }
      ensure_first_account_key: {
        Args: { p_hash: string; p_prefix: string; p_user_id: string }
        Returns: boolean
      }
      entry_vote_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          entry_id: string
          slug: string
          votes: number
        }[]
      }
      get_reputation: {
        Args: { _user_id: string }
        Returns: {
          approved_entries: number
          votes_received: number
        }[]
      }
      grant_report_credit: { Args: { _actor: string }; Returns: number }
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      public_recent_incidents: {
        Args: { _limit?: number }
        Returns: {
          checked_at: string
          error: string
          name: string
          slug: string
          status_code: number
        }[]
      }
      public_uptime_daily: {
        Args: { _days?: number }
        Returns: {
          avg_latency: number
          checks: number
          day: string
          ok: number
          slug: string
        }[]
      }
      record_access_event: {
        Args: {
          _actor: string
          _api_key_id: string
          _country: string
          _method: string
          _path: string
          _referer: string
          _surface: string
          _tier: string
          _user_agent: string
          _user_id: string
        }
        Returns: undefined
      }
      record_error_event: {
        Args: {
          _actor: string
          _detail: string
          _method: string
          _path: string
          _status: number
          _surface: string
          _tier: string
          _user_agent: string
        }
        Returns: undefined
      }
      reserve_health_receipt_nonce: {
        Args: { p_nonce_hash: string; p_principal: string }
        Returns: boolean
      }
      resolve_entry_alias: { Args: { _slug: string }; Returns: string }
      trigger_health_check_run: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      entry_category: "api" | "mcp" | "cli"
      entry_status: "pending" | "approved" | "rejected"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      entry_category: ["api", "mcp", "cli"],
      entry_status: ["pending", "approved", "rejected"],
    },
  },
} as const
