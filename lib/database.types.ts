export type UserRole = "owner" | "client";
export type LicenseModel = "use" | "white_label" | "api" | "custom";
export type LeadStatus = "new" | "contacted" | "closed";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          created_at: string;
          // Solo existe si se aplicó la migración opcional de cuentas de demo.
          demo_expires_at?: string | null;
        };
        Insert: {
          id: string;
          full_name: string;
          role: UserRole;
          created_at?: string;
          demo_expires_at?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          created_at?: string;
          demo_expires_at?: string | null;
        };
        Relationships: [];
      };
      profile_contacts: {
        Row: {
          profile_id: string;
          public_email: string | null;
          phone: string | null;
        };
        Insert: {
          profile_id: string;
          public_email?: string | null;
          phone?: string | null;
        };
        Update: {
          profile_id?: string;
          public_email?: string | null;
          phone?: string | null;
        };
        Relationships: [];
      };
      listings: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string;
          operation: "sale" | "rent";
          property_type: string;
          price: number;
          currency: "ARS" | "USD";
          bedrooms: number;
          bathrooms: number;
          area: number;
          address: string;
          neighborhood: string;
          latitude: number;
          longitude: number;
          image_url: string;
          floor_plan_url: string | null;
          model_3d_url: string | null;
          published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description: string;
          operation: "sale" | "rent";
          property_type: string;
          price: number;
          currency: "ARS" | "USD";
          bedrooms: number;
          bathrooms: number;
          area: number;
          address: string;
          neighborhood: string;
          latitude: number;
          longitude: number;
          image_url: string;
          floor_plan_url?: string | null;
          model_3d_url?: string | null;
          published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string;
          operation?: "sale" | "rent";
          property_type?: string;
          price?: number;
          currency?: "ARS" | "USD";
          bedrooms?: number;
          bathrooms?: number;
          area?: number;
          address?: string;
          neighborhood?: string;
          latitude?: number;
          longitude?: number;
          image_url?: string;
          floor_plan_url?: string | null;
          model_3d_url?: string | null;
          published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      inquiries: {
        Row: {
          id: string;
          listing_id: string;
          tenant_id: string;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          tenant_id: string;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          tenant_id?: string;
          message?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          inquiry_id: string;
          reviewer_id: string;
          target_id: string;
          score: number;
          comment: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          inquiry_id: string;
          reviewer_id: string;
          target_id: string;
          score: number;
          comment: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          inquiry_id?: string;
          reviewer_id?: string;
          target_id?: string;
          score?: number;
          comment?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      license_leads: {
        Row: {
          id: string;
          company: string;
          contact_name: string;
          email: string;
          phone: string | null;
          license_model: LicenseModel;
          message: string;
          status: LeadStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          company: string;
          contact_name: string;
          email: string;
          phone?: string | null;
          license_model: LicenseModel;
          message: string;
          status?: LeadStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          company?: string;
          contact_name?: string;
          email?: string;
          phone?: string | null;
          license_model?: LicenseModel;
          message?: string;
          status?: LeadStatus;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      member_role: "owner" | "client";
      property_operation: "sale" | "rent";
      license_model: LicenseModel;
      lead_status: LeadStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
