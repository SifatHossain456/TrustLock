'use client';
import { useState, useEffect } from 'react';
import { useDeployContract, useWaitForTransactionReceipt, useAccount } from 'wagmi';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import { parseEther } from 'viem';
import { useRouter } from 'next/navigation';
import { ESCROW_ABI, ESCROW_BYTECODE } from '@/lib/contracts/Escrow';

const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
const DURATION_OPTIONS = [
  { label: '7 days',  value: 7  },
  { label: '14 days', value: 14 },
  { label: '30 days', value: 30 },
  { label: 'Custom',  value: 0  },
];

export default function CreateForm() {
  const { isConnected, address: userAddr } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { deployContract, data: deployHash, isPending, error } = useDeployContract();
  const { isSuccess, data: receipt } = useWaitForTransactionReceipt({ hash: deployHash });
  const router = useRouter();

  const [seller,     setSeller]     = useState('');
  const [arbiter,    setArbiter]    = useState('');
  const [amount,     setAmount]     = useState('');
  const [duration,   setDuration]   = useState(14);
  const [customDays, setCustomDays] = useState('');
  const [useCustom,  setUseCustom]  = useState(false);
  const [errs,       setErrs]       = useState<Record<string, string>>({});

  const effectiveDuration = useCustom ? parseInt(customDays || '0', 10) : duration;

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!ADDR_RE.test(seller))  e.seller  = 'Invalid address';
    else if (seller.toLowerCase()  === userAddr?.toLowerCase()) e.seller  = 'Cannot be your own address';
    if (!ADDR_RE.test(arbiter)) e.arbiter = 'Invalid address';
    else if (arbiter.toLowerCase() === userAddr?.toLowerCase()) e.arbiter = 'Cannot be your own address';
    else if (arbiter.toLowerCase() === seller.toLowerCase())    e.arbiter = 'Arbiter cannot be the seller';
    const n = parseFloat(amount);
    if (isNaN(n) || n <= 0)     e.amount  = 'Enter a positive ETH amount';
    const d = effectiveDuration;
    if (isNaN(d) || d < 1 || d > 365) e.duration = 'Enter a duration between 1 and 365 days';
    setErrs(e);
    return Object.keys(e).length === 0;
  }

  function handleCreate() {
    if (!isConnected) { openConnectModal?.(); return; }
    if (ESCROW_BYTECODE === '0x') { alert('Bytecode missing — run `npm run compile`'); return; }
    if (!validate()) return;
    deployContract({
      abi: ESCROW_ABI,
      bytecode: ESCROW_BYTECODE,
      args: [seller as `0x${string}`, arbiter as `0x${string}`, BigInt(effectiveDuration)],
      value: parseEther(amount),
    });
  }

  useEffect(() => {
    if (isSuccess && receipt?.contractAddress) {
      const t = setTimeout(() => router.push(`/escrow/${receipt.contractAddress}`), 1500);
      return () => clearTimeout(t);
    }
  }, [isSuccess, receipt]);

  if (isSuccess && receipt?.contractAddress) {
    return (
      <div style={{ textAlign: 'center', padding: 32 }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#4ade80', marginBottom: 6 }}>Escrow Created!</div>
        <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#818cf8', wordBreak: 'break-all', marginBottom: 10 }}>{receipt.contractAddress}</div>
        <button
          onClick={() => navigator.clipboard.writeText(receipt.contractAddress!)}
          style={{ background: '#1a1a3e', color: '#818cf8', padding: '7px 16px', fontSize: 12, borderRadius: 6, marginBottom: 8 }}
        >
          Copy Address
        </button>
        <div style={{ color: '#64748b', fontSize: 13 }}>Opening dashboard…</div>
      </div>
    );
  }

  const addrFields = [
    { key: 'seller',  label: "Seller's Address", value: seller,  set: setSeller,  placeholder: '0x... who will receive payment', desc: 'The person delivering goods or services.' },
    { key: 'arbiter', label: "Arbiter's Address", value: arbiter, set: setArbiter, placeholder: '0x... trusted third party',       desc: 'Resolves disputes. Must be a neutral party.' },
  ];

  return (
    <div>
      {addrFields.map(f => (
        <div key={f.key} style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 5 }}>{f.label} *</label>
          <input
            value={f.value}
            onChange={e => { f.set(e.target.value); setErrs(p => ({ ...p, [f.key]: '' })); }}
            placeholder={f.placeholder}
            style={{ borderColor: errs[f.key] ? '#f87171' : undefined }}
          />
          {errs[f.key]
            ? <div style={{ color: '#f87171', fontSize: 12, marginTop: 4 }}>{errs[f.key]}</div>
            : <div style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>{f.desc}</div>
          }
        </div>
      ))}

      <div style={{ marginBottom: 16 }}>
        <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 5 }}>Amount to Lock (ETH) *</label>
        <input
          value={amount}
          onChange={e => { setAmount(e.target.value); setErrs(p => ({ ...p, amount: '' })); }}
          placeholder="0.05"
          type="number"
          min="0"
          step="any"
          style={{ borderColor: errs.amount ? '#f87171' : undefined }}
        />
        {errs.amount
          ? <div style={{ color: '#f87171', fontSize: 12, marginTop: 4 }}>{errs.amount}</div>
          : <div style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>
              This ETH will be locked until you confirm delivery or a dispute is resolved.
            </div>
        }
      </div>

      {/* Deadline duration picker */}
      <div style={{ marginBottom: 24 }}>
        <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
          Buyer Deadline *
        </label>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 10 }}>
          If you don't confirm delivery or open a dispute by this date, the seller can auto-claim.
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          {DURATION_OPTIONS.map(opt => {
            const isActive = opt.value === 0 ? useCustom : (!useCustom && duration === opt.value);
            return (
              <button
                key={opt.label}
                onClick={() => {
                  if (opt.value === 0) {
                    setUseCustom(true);
                  } else {
                    setUseCustom(false);
                    setDuration(opt.value);
                    setErrs(p => ({ ...p, duration: '' }));
                  }
                }}
                style={{
                  padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  background: isActive ? '#6366f1' : '#1a1a3e',
                  color: isActive ? 'white' : '#94a3b8',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {useCustom && (
          <input
            value={customDays}
            onChange={e => { setCustomDays(e.target.value); setErrs(p => ({ ...p, duration: '' })); }}
            placeholder="e.g. 60"
            type="number"
            min="1"
            max="365"
            style={{ borderColor: errs.duration ? '#f87171' : undefined }}
          />
        )}
        {errs.duration
          ? <div style={{ color: '#f87171', fontSize: 12, marginTop: 4 }}>{errs.duration}</div>
          : effectiveDuration >= 1 && (
            <div style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>
              Deadline: <strong style={{ color: '#818cf8' }}>
                {new Date(Date.now() + effectiveDuration * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </strong>
            </div>
          )
        }
      </div>

      {error && (
        <div style={{
          background: '#1a0a0a', border: '1px solid #7f1d1d',
          borderRadius: 8, padding: '10px 14px', marginBottom: 14,
          color: '#f87171', fontSize: 13,
        }}>
          {error.message.slice(0, 140)}
        </div>
      )}

      <button
        onClick={handleCreate}
        disabled={isPending}
        style={{
          width: '100%', padding: '14px 0',
          background: isPending ? '#1e1e4a' : 'linear-gradient(135deg, #6366f1, #818cf8)',
          color: 'white', fontSize: 15, fontWeight: 700, borderRadius: 10,
        }}
      >
        {!isConnected ? 'Connect Wallet to Create' : isPending ? 'Confirm in Wallet…' : '🔒 Create Escrow & Lock ETH'}
      </button>

      <div style={{ marginTop: 20, padding: 14, background: '#09091e', borderRadius: 8 }}>
        <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.8 }}>
          <strong style={{ color: '#94a3b8' }}>How it works:</strong><br />
          1. You lock ETH in a smart contract<br />
          2. Seller delivers goods or service off-chain<br />
          3. You confirm delivery → seller gets paid instantly<br />
          4. Unhappy? Open a dispute → arbiter decides<br />
          5. If you ignore the escrow past the deadline → seller can auto-claim
        </div>
      </div>
    </div>
  );
}
