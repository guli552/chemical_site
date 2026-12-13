export type Role = 'ADMIN' | 'STUDENT';
export type Lang = 'tk' | 'ru' | 'en';
export type Theme = 'light' | 'dark';

export interface User {
  id: number; fullName: string; username: string; email: string | null; role: Role;
  isActive: boolean; createdAt: string; lastLoginAt: string | null; language: Lang; theme: Theme;
}
export interface CategoryTr { name: string; description: string }
export interface Category {
  id: number; slug: string; imageUrl: string | null; sortOrder: number; isPublished: boolean;
  topicCount: number; createdAt: string; translations: Partial<Record<Lang, CategoryTr>>;
}
export interface TopicTr { title: string; summary: string }
export interface Topic {
  id: number;
  categoryId: number;
  slug: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  translations: Partial<Record<Lang, TopicTr>>;
  categoryName?: string;
  categoryTranslations?: Partial<Record<Lang, { name: string }>>;
  contentCounts?: {
    explanations: number;
    materials: number;
    tasks: number;
    quizzes: number;
  };
}
export interface ProgressItem {
  topicId: number; status: 'IN_PROGRESS' | 'COMPLETED'; percent: number; lastAccessedAt: string; titles: Partial<Record<Lang, string>>;
}
export interface DayPoint { date: string; count: number }
export interface StudentRow {
  id: number; fullName: string; username: string; email: string | null; isActive: boolean; createdAt: string;
  lastLoginAt: string | null; activityCount: number; startedCount: number; completedCount: number;
}