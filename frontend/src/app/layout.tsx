import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { ToastContainer } from '@/components/shared/toast';

export const metadata: Metadata = {
  title: 'BizLink CRM',
  description: 'Manage customers, deals, and sales pipeline',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://api.fontshare.com/v2/css?f[]=general-sans@200,300,400,500,600,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-lg focus:bg-gray-900 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
        >
          Skip to content
        </a>
        <Providers>{children}<ToastContainer /></Providers>
      </body>
    </html>
  );
}
