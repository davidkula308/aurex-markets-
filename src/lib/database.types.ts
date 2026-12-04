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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      customer_profiles: {
        Row: {
          country_code: string | null
          created_at: string
          kyc_status: string
          legal_name: string | null
          phone_e164: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          kyc_status?: string
          legal_name?: string | null
          phone_e164?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          country_code?: string | null
          created_at?: string
          kyc_status?: string
          legal_name?: string | null
          phone_e164?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ledger_accounts: {
        Row: {
          account_type: Database["public"]["Enums"]["ledger_account_type"]
          code: string
          created_at: string
          currency: string
          id: string
          is_system: boolean
          name: string
          normal_side: Database["public"]["Enums"]["ledger_side"]
          owner_user_id: string | null
          trading_account_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_type: Database["public"]["Enums"]["ledger_account_type"]
          code: string
          created_at?: string
          currency: string
          id?: string
          is_system?: boolean
          name: string
          normal_side: Database["public"]["Enums"]["ledger_side"]
          owner_user_id?: string | null
          trading_account_id?: string | null
        }
        Update: {
          account_type?: Database["public"]["Enums"]["ledger_account_type"]
          code?: string
          created_at?: string
          currency?: string
          id?: string
          is_system?: boolean
          name?: string
          normal_side?: Database["public"]["Enums"]["ledger_side"]
          owner_user_id?: string | null
          trading_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_accounts_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: number
          ledger_account_id: string
          side: Database["public"]["Enums"]["ledger_side"]
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency: string
          id?: never
          ledger_account_id: string
          side: Database["public"]["Enums"]["ledger_side"]
          transaction_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: never
          ledger_account_id?: string
          side?: Database["public"]["Enums"]["ledger_side"]
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_ledger_account_id_fkey"
            columns: ["ledger_account_id"]
            isOneToOne: false
            referencedRelation: "ledger_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "ledger_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_transactions: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          reference: string
          status: Database["public"]["Enums"]["ledger_transaction_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          reference: string
          status?: Database["public"]["Enums"]["ledger_transaction_status"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          reference?: string
          status?: Database["public"]["Enums"]["ledger_transaction_status"]
        }
        Relationships: []
      }
      trading_accounts: {
        Row: {
          account_number: number
          account_type: string
          created_at: string
          currency: string
          external_login: string | null
          id: string
          leverage: number
          platform: string
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_number?: never
          account_type?: string
          created_at?: string
          currency?: string
          external_login?: string | null
          id?: string
          leverage?: number
          platform?: string
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          account_number?: never
          account_type?: string
          created_at?: string
          currency?: string
          external_login?: string | null
          id?: string
          leverage?: number
          platform?: string
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_trading_account_balances: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_number: number
          balance: number
          currency: string
          status: Database["public"]["Enums"]["account_status"]
          trading_account_id: string
        }[]
      }
      open_trading_account: {
        Args: {
          p_account_type?: string
          p_currency?: string
          p_leverage?: number
        }
        Returns: {
          account_number: number
          account_type: string
          created_at: string
          currency: string
          external_login: string | null
          id: string
          leverage: number
          platform: string
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "trading_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      post_ledger_transaction: {
        Args: {
          p_description: string
          p_entries: Json
          p_idempotency_key: string
          p_metadata?: Json
          p_reference: string
        }
        Returns: string
      }
    }
    Enums: {
      account_status: "pending" | "active" | "suspended" | "closed"
      ledger_account_type:
        | "asset"
        | "liability"
        | "equity"
        | "income"
        | "expense"
      ledger_side: "debit" | "credit"
      ledger_transaction_status: "posted" | "reversed"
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
      account_status: ["pending", "active", "suspended", "closed"],
      ledger_account_type: [
        "asset",
        "liability",
        "equity",
        "income",
        "expense",
      ],
      ledger_side: ["debit", "credit"],
      ledger_transaction_status: ["posted", "reversed"],
    },
  },
} as const
