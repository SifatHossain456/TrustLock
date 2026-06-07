'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CreateForm from '@/components/Escrow/CreateForm';

const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;

export default function Home() {
  const router = useRouter();
  const [tab, setTab] = useState<'create' | 'find'>('create');
  const [addr, setAddr] = useState('');
  const [addrErr, setAddrErr] = useState('');

  function handleFind() {
    if (!ADDR_RE.test(addr)) { setAddrErr('Enter a valid 0x contract address'); return; }
    router.push(`/escrow/${addr}`);
  }

  return (
    <div style={{ padding: '40px 16px', maxWidth: 520, margin: '0 auto' }}>

      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <div style={{
          width: 72, height: 72, borderRadius: 20, margin: '0 auto 18px',
          background: 'linear-gradient(135deg, #1e1e4a, #2a2a6a)',
          border: '1px solid #3a3a8a',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36,
        }}>🔒</div>
        <h1 style={{
          fontSize: 34, fontWeight: 800, margin: '0 0 10px',
          background: 'linear-gradient(135deg, #e2e8f0, #818cf8)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>
          TrustLock
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
          Decentralized escrow on Base. Lock ETH, confirm delivery,
          resolve disputes — no middleman.
        </p>
      </div>

      {/* Feature pills */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 32 }}>
        {['🔒 Trustless', '⚖️ Dispute Resolution', '⛓️ Base Sepolia', '0️⃣ No Fees'].map(f => (
          <span key={f} style={{
            background: '#0c0c22', border: '1px solid #1a1a3e',
            borderRadius: 20, padding: '5px 12px', fontSize: 12, color: '#818cf8',
          }}>
            {f}
          </span>
        ))}
      </div>

      {/* Card */}
      <div style={{ background: '#0c0c22', border: '1px solid #1a1a3e', borderRadius: 16, overflow: 'hidden' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #1a1a3e' }}>
          {(['create', 'find'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: '14px 0',
              background: tab === t ? '#131330' : 'transparent',
              color: tab === t ? '#818cf8' : '#64748b',
              fontSize: 14, fontWeight: 600, borderRadius: 0,
              borderBottom: `2px solid ${tab === t ? '#6366f1' : 'transparent'}`,
            }}>
              {t === 'create' ? '🔒 Create Escrow' : '🔍 Open Existing'}
            </button>
          ))}
        </div>

        <div style={{ padding: 24 }}>
          {tab === 'create' ? (
            <CreateForm />
          ) : (
            <div>
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 14 }}>
                Enter the contract address of an existing TrustLock escrow to view and manage it.
              </div>
              <input
                value={addr}
                onChange={e => { setAddr(e.target.value); setAddrErr(''); }}
                placeholder="0x... escrow contract address"
                style={{ marginBottom: 8, borderColor: addrErr ? '#f87171' : undefined }}
                onKeyDown={e => e.key === 'Enter' && handleFind()}
              />
              {addrErr && <div style={{ color: '#f87171', fontSize: 12, marginBottom: 10 }}>{addrErr}</div>}
              <button
                onClick={handleFind}
                style={{
                  width: '100%', padding: '14px 0', marginTop: 8,
                  background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                  color: 'white', fontSize: 15, fontWeight: 700, borderRadius: 10,
                }}
              >
                Open Escrow Dashboard →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* How it works */}
      <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[
          { icon: '💰', title: 'Buyer locks ETH',     desc: 'Funds held in smart contract — no one can move them' },
          { icon: '📦', title: 'Seller delivers',      desc: 'Provides goods or service off-chain' },
          { icon: '✅', title: 'Buyer confirms',       desc: 'One click releases payment to seller' },
          { icon: '⚖️',  title: 'Dispute? Arbiter',    desc: 'Neutral party investigates and decides' },
        ].map(c => (
          <div key={c.title} style={{
            background: '#0c0c22', border: '1px solid #1a1a3e',
            borderRadius: 10, padding: '14px 12px',
          }}>
            <div style={{ fontSize: 20, marginBottom: 6 }}>{c.icon}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#c4b5fd', marginBottom: 4 }}>{c.title}</div>
            <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>{c.desc}</div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <a href="https://base.org" target="_blank" rel="noreferrer"
          style={{ color: '#64748b', fontSize: 12, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ background: '#0052ff', color: 'white', borderRadius: 4, padding: '2px 6px', fontSize: 10, fontWeight: 700 }}>BASE</span>
          Built on Base
        </a>
      </div>
    </div>
  );
}
