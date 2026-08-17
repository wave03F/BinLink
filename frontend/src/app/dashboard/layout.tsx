import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { AuthGuard } from '@/components/auth-guard';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-[hsl(var(--content-bg))]">
        <Sidebar />
        <div className="lg:pl-[240px]">
          <Topbar />
          <main id="main-content" className="p-6">
            <PageWrapper>{children}</PageWrapper>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
