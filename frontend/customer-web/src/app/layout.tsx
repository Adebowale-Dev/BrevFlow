import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Providers } from '@/components/providers';
import './globals.css';
import './workspace.css';
const geist = localFont({ variable: '--font-geist-sans', src: './geist.woff2' });
export const metadata: Metadata = {
  title: 'BevFlow | Your beverage account',
  description: 'Connected beverage sales and distribution.',
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
