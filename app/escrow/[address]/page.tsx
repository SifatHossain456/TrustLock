import EscrowDashboard from '@/components/Escrow/EscrowDashboard';
import Link from 'next/link';

interface Props { params: { address: string }; }

export default function EscrowPage({ params }: Props) {
  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 16px 8px' }}>
        <Link href="/" style={{ color: '#64748b', textDecoration: 'none', fontSize: 13 }}>
          ← Create New Escrow
        </Link>
      </div>
      <EscrowDashboard address={params.address as `0x${string}`} />
    </div>
  );
}
