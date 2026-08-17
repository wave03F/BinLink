'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { toast } from '@/components/shared/toast';

interface NotificationSetting {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

const defaultSettings: NotificationSetting[] = [
  { key: 'deal_won', label: 'Deal Won', description: 'Notify when a deal is marked as won', enabled: true },
  { key: 'deal_lost', label: 'Deal Lost', description: 'Notify when a deal is marked as lost', enabled: true },
  { key: 'new_lead', label: 'New Lead Assigned', description: 'Notify when a new lead is assigned to you', enabled: true },
  { key: 'task_due', label: 'Task Due', description: 'Remind when a task is approaching its due date', enabled: true },
  { key: 'quotation_accepted', label: 'Quotation Accepted', description: 'Notify when a quotation is accepted by a customer', enabled: true },
  { key: 'activity_mention', label: 'Activity Mention', description: 'Notify when you are mentioned in an activity', enabled: false },
];

export default function NotificationSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<NotificationSetting[]>(defaultSettings);

  const toggleSetting = (key: string) => {
    setSettings((prev) =>
      prev.map((s) => s.key === key ? { ...s, enabled: !s.enabled } : s)
    );
  };

  const handleSave = () => {
    // In a real app, this would save to the backend
    toast.success('Notification preferences saved');
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <button
          onClick={() => router.push('/dashboard/settings')}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Settings
        </button>
        <h1 className="text-xl font-semibold text-gray-900">Notifications</h1>
        <p className="text-sm text-gray-500 mt-0.5">Choose what notifications you receive</p>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-50">
        {settings.map((setting) => (
          <div key={setting.key} className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-sm font-medium text-gray-900">{setting.label}</p>
              <p className="text-xs text-gray-500 mt-0.5">{setting.description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={setting.enabled}
              onClick={() => toggleSetting(setting.key)}
              className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                setting.enabled ? 'bg-gray-900' : 'bg-gray-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  setting.enabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <button
          onClick={handleSave}
          className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}
