import type { Metadata } from 'next';
import Providers from '@/components/Layout/Providers';
import NavBar from '@/components/Layout/NavBar';
import './globals.css';

export const metadata: Metadata = {
  title: 'TrustLock — Decentralized Escrow on Base',
  description: 'Lock ETH in a smart contract. Confirm delivery to release funds. Open dispute if something goes wrong.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <NavBar />
          <main style={{ minHeight: 'calc(100vh - 64px)' }}>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
