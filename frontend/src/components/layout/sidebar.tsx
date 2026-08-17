'use client';

import { LogoFull } from '@/components/shared/logo';
import { SidebarContent } from './sidebar-content';

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-[240px] flex-col border-r border-gray-200 bg-white lg:flex">
      {/* Logo */}
      <div className="flex h-14 items-center px-5 border-b border-gray-100">
        <LogoFull />
      </div>

      <SidebarContent />
    </aside>
  );
}
