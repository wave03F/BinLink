'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark';
type Locale = 'en' | 'th';

interface ThemeState {
  theme: Theme;
  locale: Locale;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLocale: (locale: Locale) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      locale: 'th',
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'light' ? 'dark' : 'light' }),
      setLocale: (locale) => set({ locale }),
    }),
    { name: 'theme-storage' },
  ),
);

// Translations
export const translations = {
  en: {
    signIn: 'Sign in',
    signInDesc: 'Enter your credentials to access your account',
    email: 'Email',
    emailPlaceholder: 'you@company.com',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot password?',
    signInButton: 'Sign in',
    demo: 'Demo: admin@example.com / Admin@123',
    brandTitle: 'Sales CRM',
    heroTitle: 'Manage your sales pipeline with clarity',
    heroDesc: 'Track customers, leads, deals, and quotations in one place. Built for modern sales teams.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
  th: {
    signIn: 'เข้าสู่ระบบ',
    signInDesc: 'กรอกข้อมูลเพื่อเข้าสู่ระบบ',
    email: 'อีเมล',
    emailPlaceholder: 'you@company.com',
    password: 'รหัสผ่าน',
    passwordPlaceholder: 'กรอกรหัสผ่าน',
    rememberMe: 'จดจำฉัน',
    forgotPassword: 'ลืมรหัสผ่าน?',
    signInButton: 'เข้าสู่ระบบ',
    demo: 'ทดลองใช้: admin@example.com / Admin@123',
    brandTitle: 'Sales CRM',
    heroTitle: 'จัดการ Sales Pipeline อย่างชัดเจน',
    heroDesc: 'ติดตามลูกค้า ลีด ดีล และใบเสนอราคาในที่เดียว ออกแบบมาสำหรับทีมขายยุคใหม่',
    showPassword: 'แสดงรหัสผ่าน',
    hidePassword: 'ซ่อนรหัสผ่าน',
  },
} as const;

export function useTranslation() {
  const locale = useThemeStore((s) => s.locale);
  return translations[locale];
}
