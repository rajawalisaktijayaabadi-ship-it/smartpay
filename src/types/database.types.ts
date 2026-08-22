/**
 * Supabase Database TypeScript Definitions
 * Auto-generated & typed for SmartPay Enterprise Fintech Platform
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DbUserStatus = 'active' | 'inactive' | 'suspended' | 'pending' | 'deleted';
export type DbKycStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'revision_required' | 'suspended';
export type DbTransactionStatus = 'initiated' | 'pending' | 'processing' | 'success' | 'failed' | 'expired' | 'cancelled' | 'refunded' | 'partially_refunded';
export type DbPaymentStatus = 'created' | 'pending' | 'processing' | 'success' | 'failed' | 'expired' | 'cancelled' | 'refunded' | 'partially_refunded';
export type DbProviderStatus = 'active' | 'inactive' | 'maintenance' | 'suspended';
export type DbEnvironmentType = 'sandbox' | 'production';
export type DbSettlementStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type DbRefundStatus = 'requested' | 'pending' | 'processing' | 'completed' | 'failed' | 'rejected';
export type DbOrderStatus = 'draft' | 'pending' | 'paid' | 'processing' | 'completed' | 'cancelled' | 'failed' | 'refunded';
export type DbLedgerEntryType = 'debit' | 'credit';
export type DbRateCalculationType = 'fixed' | 'percentage';
export type DbTicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type DbTicketStatus = 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed';
export type DbRiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          display_name: string | null;
          avatar_url: string | null;
          phone: string | null;
          email: string;
          date_of_birth: string | null;
          gender: string | null;
          address: string | null;
          city: string | null;
          province: string | null;
          postal_code: string | null;
          country: string;
          status: DbUserStatus;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name: string;
          display_name?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          email: string;
          date_of_birth?: string | null;
          gender?: string | null;
          address?: string | null;
          city?: string | null;
          province?: string | null;
          postal_code?: string | null;
          country?: string;
          status?: DbUserStatus;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          full_name?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          email?: string;
          date_of_birth?: string | null;
          gender?: string | null;
          address?: string | null;
          city?: string | null;
          province?: string | null;
          postal_code?: string | null;
          country?: string;
          status?: DbUserStatus;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      roles: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      permissions: {
        Row: {
          id: string;
          code: string;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          type: string;
          status: DbUserStatus;
          logo_url: string | null;
          settings: Json;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          type?: string;
          status?: DbUserStatus;
          logo_url?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          type?: string;
          status?: DbUserStatus;
          logo_url?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      merchants: {
        Row: {
          id: string;
          organization_id: string | null;
          owner_user_id: string;
          business_name: string;
          business_type: string;
          status: DbUserStatus;
          kyc_status: DbKycStatus;
          pricing_level: string | null;
          commission_level: string | null;
          sandbox_enabled: boolean;
          production_enabled: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          owner_user_id: string;
          business_name: string;
          business_type?: string;
          status?: DbUserStatus;
          kyc_status?: DbKycStatus;
          pricing_level?: string | null;
          commission_level?: string | null;
          sandbox_enabled?: boolean;
          production_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string | null;
          owner_user_id?: string;
          business_name?: string;
          business_type?: string;
          status?: DbUserStatus;
          kyc_status?: DbKycStatus;
          pricing_level?: string | null;
          commission_level?: string | null;
          sandbox_enabled?: boolean;
          production_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      resellers: {
        Row: {
          id: string;
          organization_id: string | null;
          user_id: string;
          parent_reseller_id: string | null;
          tier: string;
          status: DbUserStatus;
          pricing_level: string | null;
          commission_level: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          user_id: string;
          parent_reseller_id?: string | null;
          tier?: string;
          status?: DbUserStatus;
          pricing_level?: string | null;
          commission_level?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string | null;
          user_id?: string;
          parent_reseller_id?: string | null;
          tier?: string;
          status?: DbUserStatus;
          pricing_level?: string | null;
          commission_level?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      wallets: {
        Row: {
          id: string;
          owner_type: string;
          owner_id: string;
          currency: string;
          available_balance: number;
          pending_balance: number;
          hold_balance: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_type: string;
          owner_id: string;
          currency?: string;
          available_balance?: number;
          pending_balance?: number;
          hold_balance?: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_type?: string;
          owner_id?: string;
          currency?: string;
          available_balance?: number;
          pending_balance?: number;
          hold_balance?: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      ledger_accounts: {
        Row: {
          id: string;
          wallet_id: string | null;
          account_code: string;
          account_type: string;
          name: string;
          currency: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          wallet_id?: string | null;
          account_code: string;
          account_type: string;
          name: string;
          currency?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          wallet_id?: string | null;
          account_code?: string;
          account_type?: string;
          name?: string;
          currency?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      ledger_transactions: {
        Row: {
          id: string;
          transaction_number: string;
          reference_type: string;
          reference_id: string;
          description: string;
          status: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          transaction_number: string;
          reference_type: string;
          reference_id: string;
          description: string;
          status?: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          transaction_number?: string;
          reference_type?: string;
          reference_id?: string;
          description?: string;
          status?: string;
          metadata?: Json;
          created_at?: string;
        };
      };
      ledger_entries: {
        Row: {
          id: string;
          ledger_transaction_id: string;
          ledger_account_id: string;
          entry_type: DbLedgerEntryType;
          amount: number;
          currency: string;
          balance_before: number;
          balance_after: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          ledger_transaction_id: string;
          ledger_account_id: string;
          entry_type: DbLedgerEntryType;
          amount: number;
          currency?: string;
          balance_before: number;
          balance_after: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          ledger_transaction_id?: string;
          ledger_account_id?: string;
          entry_type?: DbLedgerEntryType;
          amount?: number;
          currency?: string;
          balance_before?: number;
          balance_after?: number;
          created_at?: string;
        };
      };
      deposits: {
        Row: {
          id: string;
          deposit_number: string;
          wallet_id: string;
          user_id: string;
          merchant_id: string | null;
          amount: number;
          fee: number;
          unique_code: number;
          net_amount: number;
          currency: string;
          payment_method: string;
          payment_reference: string | null;
          status: DbPaymentStatus;
          expires_at: string;
          completed_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          deposit_number: string;
          wallet_id: string;
          user_id: string;
          merchant_id?: string | null;
          amount: number;
          fee?: number;
          unique_code?: number;
          net_amount: number;
          currency?: string;
          payment_method: string;
          payment_reference?: string | null;
          status?: DbPaymentStatus;
          expires_at: string;
          completed_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          deposit_number?: string;
          wallet_id?: string;
          user_id?: string;
          merchant_id?: string | null;
          amount?: number;
          fee?: number;
          unique_code?: number;
          net_amount?: number;
          currency?: string;
          payment_method?: string;
          payment_reference?: string | null;
          status?: DbPaymentStatus;
          expires_at?: string;
          completed_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      product_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          icon_url: string | null;
          description: string | null;
          status: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          icon_url?: string | null;
          description?: string | null;
          status?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          icon_url?: string | null;
          description?: string | null;
          status?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          code: string;
          sku: string;
          name: string;
          brand: string;
          description: string | null;
          product_type: string;
          status: string;
          icon_url: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          category_id: string;
          code: string;
          sku: string;
          name: string;
          brand: string;
          description?: string | null;
          product_type?: string;
          status?: string;
          icon_url?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          category_id?: string;
          code?: string;
          sku?: string;
          name?: string;
          brand?: string;
          description?: string | null;
          product_type?: string;
          status?: string;
          icon_url?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          code: string;
          sku: string;
          name: string;
          nominal: number;
          unit: string | null;
          base_cost: number;
          suggested_price: number;
          status: string;
          is_unlimited_stock: boolean;
          stock_count: number;
          sort_order: number;
          metadata: Json;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          product_id: string;
          code: string;
          sku: string;
          name: string;
          nominal?: number;
          unit?: string | null;
          base_cost?: number;
          suggested_price?: number;
          status?: string;
          is_unlimited_stock?: boolean;
          stock_count?: number;
          sort_order?: number;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          product_id?: string;
          code?: string;
          sku?: string;
          name?: string;
          nominal?: number;
          unit?: string | null;
          base_cost?: number;
          suggested_price?: number;
          status?: string;
          is_unlimited_stock?: boolean;
          stock_count?: number;
          sort_order?: number;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      providers: {
        Row: {
          id: string;
          name: string;
          code: string;
          provider_type: string;
          status: DbProviderStatus;
          environment: DbEnvironmentType;
          priority: number;
          base_url: string;
          timeout_ms: number;
          balance: number;
          last_balance_check_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          provider_type: string;
          status?: DbProviderStatus;
          environment?: DbEnvironmentType;
          priority?: number;
          base_url: string;
          timeout_ms?: number;
          balance?: number;
          last_balance_check_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          provider_type?: string;
          status?: DbProviderStatus;
          environment?: DbEnvironmentType;
          priority?: number;
          base_url?: string;
          timeout_ms?: number;
          balance?: number;
          last_balance_check_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string;
          merchant_id: string | null;
          reseller_id: string | null;
          order_type: string;
          currency: string;
          subtotal: number;
          fee: number;
          discount: number;
          total: number;
          status: DbOrderStatus;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          user_id: string;
          merchant_id?: string | null;
          reseller_id?: string | null;
          order_type: string;
          currency?: string;
          subtotal: number;
          fee?: number;
          discount?: number;
          total: number;
          status?: DbOrderStatus;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string;
          merchant_id?: string | null;
          reseller_id?: string | null;
          order_type?: string;
          currency?: string;
          subtotal?: number;
          fee?: number;
          discount?: number;
          total?: number;
          status?: DbOrderStatus;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          transaction_number: string;
          order_id: string;
          user_id: string;
          merchant_id: string | null;
          reseller_id: string | null;
          variant_id: string;
          provider_id: string | null;
          customer_target: string;
          amount: number;
          fee: number;
          discount: number;
          total: number;
          currency: string;
          status: DbTransactionStatus;
          provider_reference: string | null;
          customer_reference: string | null;
          merchant_reference: string | null;
          serial_number: string | null;
          idempotency_key: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          transaction_number: string;
          order_id: string;
          user_id: string;
          merchant_id?: string | null;
          reseller_id?: string | null;
          variant_id: string;
          provider_id?: string | null;
          customer_target: string;
          amount: number;
          fee?: number;
          discount?: number;
          total: number;
          currency?: string;
          status?: DbTransactionStatus;
          provider_reference?: string | null;
          customer_reference?: string | null;
          merchant_reference?: string | null;
          serial_number?: string | null;
          idempotency_key?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          transaction_number?: string;
          order_id?: string;
          user_id?: string;
          merchant_id?: string | null;
          reseller_id?: string | null;
          variant_id?: string;
          provider_id?: string | null;
          customer_target?: string;
          amount?: number;
          fee?: number;
          discount?: number;
          total?: number;
          currency?: string;
          status?: DbTransactionStatus;
          provider_reference?: string | null;
          customer_reference?: string | null;
          merchant_reference?: string | null;
          serial_number?: string | null;
          idempotency_key?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
      };
      payment_methods: {
        Row: {
          id: string;
          code: string;
          name: string;
          category: string;
          icon_url: string | null;
          fee_fixed: number;
          fee_percentage: number;
          min_amount: number;
          max_amount: number;
          status: string;
          configuration: Json;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          category: string;
          icon_url?: string | null;
          fee_fixed?: number;
          fee_percentage?: number;
          min_amount?: number;
          max_amount?: number;
          status?: string;
          configuration?: Json;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          category?: string;
          icon_url?: string | null;
          fee_fixed?: number;
          fee_percentage?: number;
          min_amount?: number;
          max_amount?: number;
          status?: string;
          configuration?: Json;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      system_settings: {
        Row: {
          id: string;
          key: string;
          value: Json;
          value_type: string;
          category: string;
          description: string | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value: Json;
          value_type?: string;
          category?: string;
          description?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: Json;
          value_type?: string;
          category?: string;
          description?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {};
    Functions: {
      credit_wallet: {
        Args: {
          p_wallet_id: string;
          p_amount: number;
          p_ref_type: string;
          p_ref_id: string;
          p_description: string;
        };
        Returns: Json;
      };
      debit_wallet: {
        Args: {
          p_wallet_id: string;
          p_amount: number;
          p_ref_type: string;
          p_ref_id: string;
          p_description: string;
        };
        Returns: Json;
      };
      generate_business_number: {
        Args: {
          prefix_code: string;
        };
        Returns: string;
      };
      current_profile_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      is_platform_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_status: DbUserStatus;
      kyc_status: DbKycStatus;
      transaction_status: DbTransactionStatus;
      payment_status: DbPaymentStatus;
      provider_status: DbProviderStatus;
      environment_type: DbEnvironmentType;
      settlement_status: DbSettlementStatus;
      refund_status: DbRefundStatus;
      order_status: DbOrderStatus;
      ledger_entry_type: DbLedgerEntryType;
      rate_calculation_type: DbRateCalculationType;
      ticket_priority: DbTicketPriority;
      ticket_status: DbTicketStatus;
      risk_severity: DbRiskSeverity;
    };
    CompositeTypes: {};
  };
}
