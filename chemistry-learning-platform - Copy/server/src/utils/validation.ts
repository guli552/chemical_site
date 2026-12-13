import { z } from 'zod';

// Validation messages are KEYS – the frontend translates them (errors.<key>).
export const usernameSchema = z.string().trim().regex(/^[A-Za-z0-9_.]{3,30}$/, 'username_invalid');
export const passwordSchema = z.string().min(8, 'password_short').max(72, 'password_long');
export const fullNameSchema = z.string().trim().min(2, 'fullname_required').max(100, 'fullname_required');
export const emailSchema = z
  .union([z.literal(''), z.string().trim().email('email_invalid').max(254, 'email_invalid')])
  .nullable()
  .optional()
  .transform((v) => (v ? v.toLowerCase() : null));
export const langSchema = z.enum(['tk', 'ru', 'en']);
export const themeSchema = z.enum(['light', 'dark']);
