'use client';

import { useState, useEffect, useRef } from 'react';
import { Bell, Menu, Check } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MobileSidebar } from './mobile-sidebar';
import { SidebarContent } from './sidebar-content';
import { GlobalSearch } from './global-search';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

export function Topbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notiOpen, setNotiOpen] = useState(false);
  const notiRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Fetch unread count
  const { data: unreadData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      const res = await api.get('/notifications/unread-count');
      return res.data.data ?? res.data;
    },
    refetchInterval: 30000, // Poll every 30 seconds
  });

  // Fetch recent notifications when dropdown opens
  const { data: notificationsData, isLoading: notiLoading } = useQuery({
    queryKey: ['notifications', 'recent'],
    queryFn: async () => {
      const res = await api.get('/notifications', { params: { limit: 10 } });
      return res.data;
    },
    enabled: notiOpen,
  });

  // Mark as read
  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Mark all as read
  const markAllReadMutation = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = unreadData?.count ?? unreadData ?? 0;
  const notifications = notificationsData?.data || [];

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notiRef.current && !notiRef.current.contains(e.target as Node)) {
        setNotiOpen(false);
      }
    };
    if (notiOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [notiOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-4 border-b border-gray-200 bg-white/80 backdrop-blur-sm px-6">
        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden rounded-md p-1.5 text-gray-500 hover:bg-gray-100"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Mobile logo */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-gray-900 to-gray-700">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-white">
              <circle cx="9" cy="12" r="5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="15" cy="12" r="5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M12 8.35C13.1 9.3 13.8 10.6 13.8 12c0 1.4-.7 2.7-1.8 3.65" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-sm font-bold text-gray-900">Biz<span className="text-blue-600">Link</span></span>
        </div>

        {/* Search */}
        <GlobalSearch />

        {/* Spacer on mobile */}
        <div className="flex-1 sm:hidden" />

        {/* Notifications */}
        <div ref={notiRef} className="relative">
          <button
            onClick={() => setNotiOpen(!notiOpen)}
            className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 transition-colors"
            aria-label="Notifications"
            aria-expanded={notiOpen}
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown */}
          {notiOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-xl border border-gray-200 bg-white shadow-xl animate-in fade-in slide-in-from-top-2 duration-150 z-50">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllReadMutation.mutate()}
                    className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    <Check className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-80 overflow-y-auto">
                {notiLoading ? (
                  <div className="p-6 text-center">
                    <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-6 text-center">
                    <Bell className="mx-auto h-8 w-8 text-gray-200" />
                    <p className="mt-2 text-sm text-gray-400">No notifications</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {notifications.map((noti: any) => (
                      <button
                        key={noti.id}
                        onClick={() => {
                          if (!noti.readAt) markReadMutation.mutate(noti.id);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                          !noti.readAt ? 'bg-blue-50/30' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!noti.readAt && (
                            <div className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm leading-snug ${!noti.readAt ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                              {noti.title || noti.message}
                            </p>
                            {noti.body && (
                              <p className="text-xs text-gray-500 mt-0.5 truncate">{noti.body}</p>
                            )}
                            <p className="text-[11px] text-gray-400 mt-1">
                              {noti.createdAt ? formatDateTime(noti.createdAt) : ''}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="border-t border-gray-100 px-4 py-2.5">
                  <button
                    onClick={() => {
                      setNotiOpen(false);
                      window.location.href = '/dashboard/settings/notifications';
                    }}
                    className="w-full text-center text-xs font-medium text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Notification settings
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Mobile sidebar */}
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <SidebarContent onNavigate={() => setMobileOpen(false)} />
      </MobileSidebar>
    </>
  );
}
