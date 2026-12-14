export type DocumentType = 'COURS' | 'TD' | 'TP' | 'EXAMEN' | 'CORRIGE' | 'SUPPORT' | 'PROJET' | 'RAPPORT';
export type ValidationStatus = 'PENDING' | 'VALIDATED' | 'REJECTED';
export type AnnouncementCategory = 'GENERALE' | 'PEDAGOGIQUE' | 'ADMINISTRATIVE' | 'URGENTE';
export type ConcernStatus = 'NEW' | 'IN_PROGRESS' | 'WAITING' | 'RESOLVED' | 'CLOSED';
export type ProjectModerationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type NotificationType = 'ANNOUNCEMENT' | 'DOCUMENT' | 'CONCERN_UPDATE' | 'FORUM_REPLY' | 'PROJECT_APPROVED' | 'EVENT_REMINDER';
export type ReportStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';
export type ReportContentType = 'FORUM_TOPIC' | 'FORUM_REPLY' | 'PROJECT' | 'COMMENT';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';
export type AppRole = 'ADMIN' | 'MODERATOR' | 'DELEGATE' | 'TEACHER' | 'STUDENT';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string; status: AccountStatus; created_at: string; updated_at: string };
        Insert: { id: string; display_name: string; status?: AccountStatus; created_at?: string; updated_at?: string };
        Update: { id?: string; display_name?: string; status?: AccountStatus; updated_at?: string };
      };
      user_roles: {
        Row: { user_id: string; role: AppRole; assigned_by: string | null; assigned_at: string };
        Insert: { user_id: string; role: AppRole; assigned_by?: string | null; assigned_at?: string };
        Update: { user_id?: string; role?: AppRole; assigned_by?: string | null; assigned_at?: string };
      };
      promotions: {
        Row: { id: string; nom: string; code: string; niveau: string; created_at: string; updated_at: string };
        Insert: { id?: string; nom: string; code: string; niveau: string; created_at?: string; updated_at?: string };
        Update: { id?: string; nom?: string; code?: string; niveau?: string; updated_at?: string };
      };
      subjects: {
        Row: { id: string; promotion_id: string; nom: string; code: string; created_at: string; updated_at: string };
        Insert: { id?: string; promotion_id: string; nom: string; code: string; created_at?: string; updated_at?: string };
        Update: { id?: string; promotion_id?: string; nom?: string; code?: string; updated_at?: string };
      };
      documents: {
        Row: { id: string; subject_id: string; uploader_id: string; titre: string; type_document: DocumentType; fichier_nom: string; fichier_url: string; taille_octets: number; statut_validation: ValidationStatus; created_at: string; updated_at: string };
        Insert: { id?: string; subject_id: string; uploader_id: string; titre: string; type_document: DocumentType; fichier_nom: string; fichier_url: string; taille_octets: number; statut_validation?: ValidationStatus; created_at?: string; updated_at?: string };
        Update: { id?: string; subject_id?: string; uploader_id?: string; titre?: string; type_document?: DocumentType; fichier_nom?: string; fichier_url?: string; taille_octets?: number; statut_validation?: ValidationStatus; updated_at?: string };
      };
      notifications: {
        Row: { id: string; user_id: string; type: NotificationType; titre: string; contenu: string; lu: boolean; href: string; created_at: string };
        Insert: { id?: string; user_id: string; type: NotificationType; titre: string; contenu: string; lu?: boolean; href?: string; created_at?: string };
        Update: { lu?: boolean };
      };
      push_subscriptions: {
        Row: { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; created_at: string; updated_at: string };
        Insert: { id?: string; user_id: string; endpoint: string; p256dh: string; auth: string; created_at?: string; updated_at?: string };
        Update: { user_id?: string; endpoint?: string; p256dh?: string; auth?: string; updated_at?: string };
      };
      timetable: {
        Row: { id: number; image_path: string; updated_by: string; updated_at: string };
        Insert: { id?: number; image_path: string; updated_by: string; updated_at?: string };
        Update: { id?: number; image_path?: string; updated_by?: string; updated_at?: string };
      };
    };
  };
}
