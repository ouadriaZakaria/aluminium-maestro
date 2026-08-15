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
      bons_commande: {
        Row: {
          created_at: string
          devis_id: string
          id: string
          numero: string
          poseur_id: string | null
          statut: Database["public"]["Enums"]["commande_status"]
          total_ht_locked: number
        }
        Insert: {
          created_at?: string
          devis_id: string
          id?: string
          numero: string
          poseur_id?: string | null
          statut?: Database["public"]["Enums"]["commande_status"]
          total_ht_locked: number
        }
        Update: {
          created_at?: string
          devis_id?: string
          id?: string
          numero?: string
          poseur_id?: string | null
          statut?: Database["public"]["Enums"]["commande_status"]
          total_ht_locked?: number
        }
        Relationships: [
          {
            foreignKeyName: "bons_commande_devis_id_fkey"
            columns: ["devis_id"]
            isOneToOne: true
            referencedRelation: "devis"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogue_produits: {
        Row: {
          actif: boolean
          created_at: string
          designation: string
          id: string
          prix_base_unitaire: number
          profil_code: string
          reference: string
          traverse: Database["public"]["Enums"]["traverse_type"] | null
          type_ouvrage: Database["public"]["Enums"]["type_ouvrage"]
          unite_mesure: Database["public"]["Enums"]["unite_mesure"]
          vitrage: Database["public"]["Enums"]["vitrage_type"] | null
        }
        Insert: {
          actif?: boolean
          created_at?: string
          designation?: string
          id?: string
          prix_base_unitaire: number
          profil_code: string
          reference: string
          traverse?: Database["public"]["Enums"]["traverse_type"] | null
          type_ouvrage: Database["public"]["Enums"]["type_ouvrage"]
          unite_mesure: Database["public"]["Enums"]["unite_mesure"]
          vitrage?: Database["public"]["Enums"]["vitrage_type"] | null
        }
        Update: {
          actif?: boolean
          created_at?: string
          designation?: string
          id?: string
          prix_base_unitaire?: number
          profil_code?: string
          reference?: string
          traverse?: Database["public"]["Enums"]["traverse_type"] | null
          type_ouvrage?: Database["public"]["Enums"]["type_ouvrage"]
          unite_mesure?: Database["public"]["Enums"]["unite_mesure"]
          vitrage?: Database["public"]["Enums"]["vitrage_type"] | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          adresse: string | null
          code_client: string
          created_at: string
          created_by: string | null
          gps_lat: number | null
          gps_lng: number | null
          id: string
          mode_paiement_defaut:
            | Database["public"]["Enums"]["payment_mode"]
            | null
          nom: string
          telephone: string | null
          wilaya: string | null
        }
        Insert: {
          adresse?: string | null
          code_client?: string
          created_at?: string
          created_by?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          mode_paiement_defaut?:
            | Database["public"]["Enums"]["payment_mode"]
            | null
          nom: string
          telephone?: string | null
          wilaya?: string | null
        }
        Update: {
          adresse?: string | null
          code_client?: string
          created_at?: string
          created_by?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          mode_paiement_defaut?:
            | Database["public"]["Enums"]["payment_mode"]
            | null
          nom?: string
          telephone?: string | null
          wilaya?: string | null
        }
        Relationships: []
      }
      devis: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          date_validite: string | null
          faux_frais_pct: number
          id: string
          numero: string
          remarque: string | null
          signature_url: string | null
          signe_at: string | null
          statut: Database["public"]["Enums"]["devis_status"]
          total_ht: number
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          date_validite?: string | null
          faux_frais_pct?: number
          id?: string
          numero: string
          remarque?: string | null
          signature_url?: string | null
          signe_at?: string | null
          statut?: Database["public"]["Enums"]["devis_status"]
          total_ht?: number
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          date_validite?: string | null
          faux_frais_pct?: number
          id?: string
          numero?: string
          remarque?: string | null
          signature_url?: string | null
          signe_at?: string | null
          statut?: Database["public"]["Enums"]["devis_status"]
          total_ht?: number
        }
        Relationships: [
          {
            foreignKeyName: "devis_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      devis_lignes: {
        Row: {
          catalogue_produit_id: string
          consommables: number
          created_at: string
          devis_id: string
          hauteur_mm: number
          id: string
          interieur_exterieur: string | null
          largeur_mm: number
          main_oeuvre: number
          photos: Json
          position_fixe: Database["public"]["Enums"]["position_fixe"] | null
          prix_calcule: number
          quantite: number
          remarque: string | null
        }
        Insert: {
          catalogue_produit_id: string
          consommables?: number
          created_at?: string
          devis_id: string
          hauteur_mm: number
          id?: string
          interieur_exterieur?: string | null
          largeur_mm: number
          main_oeuvre?: number
          photos?: Json
          position_fixe?: Database["public"]["Enums"]["position_fixe"] | null
          prix_calcule: number
          quantite?: number
          remarque?: string | null
        }
        Update: {
          catalogue_produit_id?: string
          consommables?: number
          created_at?: string
          devis_id?: string
          hauteur_mm?: number
          id?: string
          interieur_exterieur?: string | null
          largeur_mm?: number
          main_oeuvre?: number
          photos?: Json
          position_fixe?: Database["public"]["Enums"]["position_fixe"] | null
          prix_calcule?: number
          quantite?: number
          remarque?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devis_lignes_catalogue_produit_id_fkey"
            columns: ["catalogue_produit_id"]
            isOneToOne: false
            referencedRelation: "catalogue_produits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devis_lignes_devis_id_fkey"
            columns: ["devis_id"]
            isOneToOne: false
            referencedRelation: "devis"
            referencedColumns: ["id"]
          },
        ]
      }
      factures: {
        Row: {
          bon_commande_id: string
          created_at: string
          id: string
          montant_total: number
          numero: string
        }
        Insert: {
          bon_commande_id: string
          created_at?: string
          id?: string
          montant_total: number
          numero: string
        }
        Update: {
          bon_commande_id?: string
          created_at?: string
          id?: string
          montant_total?: number
          numero?: string
        }
        Relationships: [
          {
            foreignKeyName: "factures_bon_commande_id_fkey"
            columns: ["bon_commande_id"]
            isOneToOne: false
            referencedRelation: "bons_commande"
            referencedColumns: ["id"]
          },
        ]
      }
      matiere_premiere: {
        Row: {
          created_at: string
          id: string
          nom: string
          prix_unitaire: number
          quantite_stock: number
          seuil_alerte: number
          unite: string
        }
        Insert: {
          created_at?: string
          id?: string
          nom: string
          prix_unitaire: number
          quantite_stock?: number
          seuil_alerte?: number
          unite: string
        }
        Update: {
          created_at?: string
          id?: string
          nom?: string
          prix_unitaire?: number
          quantite_stock?: number
          seuil_alerte?: number
          unite?: string
        }
        Relationships: []
      }
      mouvements_stock: {
        Row: {
          bon_commande_id: string | null
          created_at: string
          created_by: string | null
          id: string
          matiere_premiere_id: string
          motif: string
          quantite: number
        }
        Insert: {
          bon_commande_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          matiere_premiere_id: string
          motif: string
          quantite: number
        }
        Update: {
          bon_commande_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          matiere_premiere_id?: string
          motif?: string
          quantite?: number
        }
        Relationships: [
          {
            foreignKeyName: "mouvements_stock_bon_commande_fk"
            columns: ["bon_commande_id"]
            isOneToOne: false
            referencedRelation: "bons_commande"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mouvements_stock_matiere_premiere_id_fkey"
            columns: ["matiere_premiere_id"]
            isOneToOne: false
            referencedRelation: "matiere_premiere"
            referencedColumns: ["id"]
          },
        ]
      }
      paiements: {
        Row: {
          created_by: string | null
          date_paiement: string
          facture_id: string
          id: string
          mode: Database["public"]["Enums"]["payment_mode"]
          montant: number
        }
        Insert: {
          created_by?: string | null
          date_paiement?: string
          facture_id: string
          id?: string
          mode: Database["public"]["Enums"]["payment_mode"]
          montant: number
        }
        Update: {
          created_by?: string | null
          date_paiement?: string
          facture_id?: string
          id?: string
          mode?: Database["public"]["Enums"]["payment_mode"]
          montant?: number
        }
        Relationships: [
          {
            foreignKeyName: "paiements_facture_id_fkey"
            columns: ["facture_id"]
            isOneToOne: false
            referencedRelation: "factures"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          nom: string
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          nom: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nom?: string
        }
        Relationships: []
      }
      releves_mesure: {
        Row: {
          bon_commande_id: string | null
          captured_offline: boolean
          created_at: string
          id: string
          payload: Json
          photos: Json
          synced_at: string | null
          worker_id: string
        }
        Insert: {
          bon_commande_id?: string | null
          captured_offline?: boolean
          created_at?: string
          id?: string
          payload: Json
          photos?: Json
          synced_at?: string | null
          worker_id: string
        }
        Update: {
          bon_commande_id?: string | null
          captured_offline?: boolean
          created_at?: string
          id?: string
          payload?: Json
          photos?: Json
          synced_at?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "releves_mesure_bon_commande_id_fkey"
            columns: ["bon_commande_id"]
            isOneToOne: false
            referencedRelation: "bons_commande"
            referencedColumns: ["id"]
          },
        ]
      }
      societe: {
        Row: {
          adresse: string
          art: string
          email: string
          id: boolean
          nif: string
          nis: string
          raison_sociale: string
          rc: string
          rib: string
          telephone: string
          updated_at: string
        }
        Insert: {
          adresse?: string
          art?: string
          email?: string
          id?: boolean
          nif?: string
          nis?: string
          raison_sociale?: string
          rc?: string
          rib?: string
          telephone?: string
          updated_at?: string
        }
        Update: {
          adresse?: string
          art?: string
          email?: string
          id?: boolean
          nif?: string
          nis?: string
          raison_sociale?: string
          rc?: string
          rib?: string
          telephone?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          actif: boolean
          created_at: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          actif?: boolean
          created_at?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          actif?: boolean
          created_at?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      convertir_devis: {
        Args: { _devis_id: string }
        Returns: {
          created_at: string
          devis_id: string
          id: string
          numero: string
          poseur_id: string | null
          statut: Database["public"]["Enums"]["commande_status"]
          total_ht_locked: number
        }
        SetofOptions: {
          from: "*"
          to: "bons_commande"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      demarrer_production: {
        Args: { _bc_id: string; _consommations: Json }
        Returns: {
          created_at: string
          devis_id: string
          id: string
          numero: string
          poseur_id: string | null
          statut: Database["public"]["Enums"]["commande_status"]
          total_ht_locked: number
        }
        SetofOptions: {
          from: "*"
          to: "bons_commande"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      prochain_numero_devis: { Args: never; Returns: string }
      prochain_numero_facture: { Args: never; Returns: string }
    }
    Enums: {
      commande_status: "en_attente" | "en_production" | "termine" | "livre"
      devis_status: "brouillon" | "envoye" | "signe" | "expire" | "converti"
      payment_mode: "espece" | "cheque"
      position_fixe: "haut" | "bas" | "gauche" | "droit"
      traverse_type: "avec_couvre_joint" | "sans_couvre_joint"
      type_ouvrage: "fenetre" | "porte" | "baie_coulissante"
      unite_mesure: "m_lineaire" | "m_carre"
      user_role: "owner" | "office" | "worker"
      vitrage_type: "simple" | "double"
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
      commande_status: ["en_attente", "en_production", "termine", "livre"],
      devis_status: ["brouillon", "envoye", "signe", "expire", "converti"],
      payment_mode: ["espece", "cheque"],
      position_fixe: ["haut", "bas", "gauche", "droit"],
      traverse_type: ["avec_couvre_joint", "sans_couvre_joint"],
      type_ouvrage: ["fenetre", "porte", "baie_coulissante"],
      unite_mesure: ["m_lineaire", "m_carre"],
      user_role: ["owner", "office", "worker"],
      vitrage_type: ["simple", "double"],
    },
  },
} as const
