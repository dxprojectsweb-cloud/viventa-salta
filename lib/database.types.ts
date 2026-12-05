export type UserRole = "owner" | "client";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role: UserRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          created_at?: string;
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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
