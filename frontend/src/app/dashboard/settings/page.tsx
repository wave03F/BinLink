'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Settings, User, Shield, Database, Bell } from 'lucide-react';
import { usePermissions } from '@/hooks/use-permissions';

const settingsCards = [
  { icon: User, title: 'Profile', description: 'Update your personal information', href: '/dashboard/settings/profile', requireAdmin: false },
  { icon: Shield, title: 'Security', description: 'Manage password and authentication', href: '/dashboard/settings/security', requireAdmin: false },
  { icon: Database, title: 'Pipeline', description: 'Configure pipeline stages', href: '/dashboard/settings/pipeline', requireAdmin: true },
  { icon: Bell, title: 'Notifications', description: 'Manage notification preferences', href: '/dashboard/settings/notifications', requireAdmin: false },
];

export default function SettingsPage() {
  const router = useRouter();
  const { isAdmin } = usePermissions();

  const visibleCards = settingsCards.filter((card) => !card.requireAdmin || isAdmin);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your account and system settings</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {visibleCards.map((card, i) => (
          <motion.button
            key={card.title}
            onClick={() => router.push(card.href)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            whileHover={{ y: -2, boxShadow: '0 4px 12px -2px rgba(0,0,0,0.06)' }}
            whileTap={{ scale: 0.98 }}
            className="rounded-xl border border-gray-100 bg-white p-5 hover:border-gray-200 transition-colors text-left w-full"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-50">
                <card.icon className="h-4.5 w-4.5 text-gray-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{card.title}</p>
                <p className="text-xs text-gray-500">{card.description}</p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
