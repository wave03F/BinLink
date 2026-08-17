'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/auth-store';
import { useThemeStore, useTranslation } from '@/lib/theme-store';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading } = useAuthStore();
  const { theme, toggleTheme, locale, setLocale } = useThemeStore();
  const t = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const remembered = localStorage.getItem('rememberedEmail');
    if (remembered) {
      setEmail(remembered);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await login(email, password);
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      router.push('/dashboard');
    } catch (err: any) {
      const message =
        err?.response?.data?.error?.message || 'Invalid email or password';
      setError(message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Panel: Branding — uses sidebar-bg (#1f1f1f) */}
      <motion.div
        className="md:w-5/12 lg:w-[45%] bg-[hsl(var(--sidebar-bg))] text-white flex flex-col justify-between p-8 md:p-12 lg:p-16 relative overflow-hidden"
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
      >
        {/* Background gradient for depth */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 100% 100%, hsl(0 0% 40%) 0%, transparent 50%)' }}
        />

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white">
              <circle cx="9" cy="12" r="5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="15" cy="12" r="5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M12 8.35C13.1 9.3 13.8 10.6 13.8 12c0 1.4-.7 2.7-1.8 3.65" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-[32px] font-bold tracking-tight text-white">BizLink</span>
        </div>

        {/* Headline & Copy */}
        <div className="flex flex-col gap-8 relative z-10 my-16 md:my-0">
          <h1 className="text-[40px] lg:text-[48px] font-bold text-white leading-tight tracking-[-0.02em]">
            {t.heroTitle}
          </h1>
          <p className="text-base text-white/50 max-w-md leading-relaxed">
            {t.heroDesc}
          </p>
        </div>

        {/* Spacer */}
        <div className="hidden md:block" />
      </motion.div>

      {/* Right Panel: Sign In Form — uses content-bg (#f6f7ed) */}
      <motion.div
        className="flex-1 bg-[hsl(var(--content-bg))] flex flex-col relative"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
      >
        {/* Top Right Controls */}
        <div className="absolute top-6 right-6 md:top-8 md:right-8 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLocale(locale === 'en' ? 'th' : 'en')}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-border hover:bg-surface transition-colors text-foreground text-[14px] font-medium"
            aria-label="Toggle language"
          >
            {locale === 'en' ? 'TH' : 'EN'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 flex items-center justify-center rounded-full border border-border hover:bg-surface transition-colors text-foreground"
            aria-label="Toggle dark mode"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Form Container */}
        <div className="flex-1 flex flex-col justify-center items-center p-8 md:p-12 lg:p-16">
          <div className="w-full max-w-[400px] flex flex-col gap-8">
            {/* Header */}
            <div className="flex flex-col gap-2 text-center md:text-left">
              <h2 className="text-[32px] font-semibold text-foreground leading-[40px] tracking-[-0.01em]">
                {t.signIn}
              </h2>
              <p className="text-[14px] text-muted-foreground leading-5">
                {t.signInDesc}
              </p>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                <p className="text-[14px] text-red-600">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                {/* Email */}
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="email"
                    className="text-[14px] font-medium text-foreground leading-5"
                  >
                    {t.email}
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder={t.emailPlaceholder}
                    className="w-full h-11 px-4 rounded-lg bg-surface border border-border focus:border-foreground focus:ring-1 focus:ring-foreground outline-none transition-all text-[14px] text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                {/* Password */}
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="password"
                    className="text-[14px] font-medium text-foreground leading-5"
                  >
                    {t.password}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder={t.passwordPlaceholder}
                      className="w-full h-11 px-4 pr-11 rounded-lg bg-surface border border-border focus:border-foreground focus:ring-1 focus:ring-foreground outline-none transition-all text-[14px] text-foreground placeholder:text-muted-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? t.hidePassword : t.showPassword}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Options */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-border text-foreground focus:ring-foreground focus:ring-offset-[hsl(var(--content-bg))] cursor-pointer"
                  />
                  <span className="text-[14px] text-muted-foreground group-hover:text-foreground transition-colors">
                    {t.rememberMe}
                  </span>
                </label>
                <a
                  href="/forgot-password"
                  className="text-[14px] font-medium text-foreground hover:text-foreground/70 transition-colors"
                >
                  {t.forgotPassword}
                </a>
              </div>

              {/* Submit Button — uses primary (#1f1f1f) */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 flex items-center justify-center rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-[14px] font-medium transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  t.signInButton
                )}
              </button>
            </form>

            {/* Demo credentials */}
            <div className="text-center mt-4">
              <p className="text-[14px] text-muted-foreground">
                {t.demo}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
