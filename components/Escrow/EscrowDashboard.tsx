'use client';
import { useEffect } from 'react';
import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useAccount } from 'wagmi';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import { formatEther } from 'viem';
import { ESCROW_ABI } from '@/lib/contracts/Escrow';

interface Props { address: `0x${string}`; }

const STATE_LABELS = ['Awaiting Delivery', 'Disputed', 'Complete', 'Refunded'];
const STATE_COLORS = ['#6366f1', '#fbbf24', '#4ade80', '#94a3b8'];
const STATE_ICONS  = ['⏳', '⚠️', '✅', '↩️'];

function DeadlineBanner({ deadline, state }: { deadline: bigint; state: number }) {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const expired = now > deadline;
  const deadlineDate = new Date(Number(deadline) * 1000);
  const diffMs = Number(deadline) * 1000 - Date.now();
  const diffDays = Math.ceil(diffMs / 86400000);

  if (state >= 2) return null;

  return (
    <div style={{
      background: expired ? '#1a0a0a' : '#0c0c22',
      border: `1px solid ${expired ? '#7f1d1d' : '#2a2a5a'}`,
      borderRadius: 8, padding: '10px 16px', marginBottom: 20,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
    }}>
      <div>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2, textTransform: 'uppercase', letterSpacing: 1 }}>
          Buyer Deadline
        </div>
        <div style={{ fontSize: 13, color: expired ? '#f87171' : '#e2e8f0', fontWeight: 600 }}>
          {deadlineDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
      </div>
      <div style={{
        fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20,
        background: expired ? '#7f1d1d33' : diffDays <= 3 ? '#78350f33' : '#1a1a4a',
        color: expired ? '#f87171' : diffDays <= 3 ? '#fbbf24' : '#818cf8',
      }}>
        {expired ? 'EXPIRED' : diffDays === 1 ? 'Due tomorrow' : `${diffDays} days left`}
      </div>
    </div>
  );
}

export default function EscrowDashboard({ address }: Props) {
  const { address: userAddr, isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();

  const { data: buyer,     refetch: r1 } = useReadContract({ address, abi: ESCROW_ABI, functionName: 'buyer' });
  const { data: seller,    refetch: r2 } = useReadContract({ address, abi: ESCROW_ABI, functionName: 'seller' });
  const { data: arbiter,   refetch: r3 } = useReadContract({ address, abi: ESCROW_ABI, functionName: 'arbiter' });
  const { data: amount,    refetch: r4 } = useReadContract({ address, abi: ESCROW_ABI, functionName: 'amount' });
  const { data: stateRaw,  refetch: r5 } = useReadContract({ address, abi: ESCROW_ABI, functionName: 'state' });
  const { data: createdAt             }  = useReadContract({ address, abi: ESCROW_ABI, functionName: 'createdAt' });
  const { data: deadline              }  = useReadContract({ address, abi: ESCROW_ABI, functionName: 'deadline' });

  const state = stateRaw !== undefined ? Number(stateRaw) : -1;
  const now = BigInt(Math.floor(Date.now() / 1000));
  const deadlineExpired = deadline !== undefined && now > (deadline as bigint);

  const { writeContract, data: txHash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: txDone } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => {
    if (txDone) { r1(); r2(); r3(); r4(); r5(); }
  }, [txDone]);

  const isBuyer   = !!userAddr && userAddr.toLowerCase() === (buyer   as string | undefined)?.toLowerCase();
  const isSeller  = !!userAddr && userAddr.toLowerCase() === (seller  as string | undefined)?.toLowerCase();
  const isArbiter = !!userAddr && userAddr.toLowerCase() === (arbiter as string | undefined)?.toLowerCase();

  const myRole = isBuyer ? 'Buyer' : isSeller ? 'Seller' : isArbiter ? 'Arbiter' : null;

  function write(fn: string, args: unknown[] = []) {
    writeContract({ address, abi: ESCROW_ABI, functionName: fn as 'confirmDelivery', args: args as [] });
  }

  const createdDate = createdAt
    ? new Date(Number(createdAt) * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '32px 16px' }}>

      {/* Contract address */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>
          Escrow Contract
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#818cf8', wordBreak: 'break-all', flex: 1 }}>
            {address}
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(address)}
            style={{ flexShrink: 0, padding: '4px 10px', background: '#1a1a3e', color: '#818cf8', fontSize: 11, borderRadius: 6 }}
          >
            Copy
          </button>
        </div>
      </div>

      {/* State banner */}
      {state >= 0 && (
        <div style={{
          background: `${STATE_COLORS[state]}18`,
          border: `1px solid ${STATE_COLORS[state]}44`,
          borderRadius: 12, padding: '16px 20px', marginBottom: 24,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ fontSize: 22 }}>{STATE_ICONS[state]}</div>
            <div style={{ fontWeight: 700, fontSize: 18, color: STATE_COLORS[state], marginTop: 4 }}>
              {STATE_LABELS[state]}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Created {createdDate}</div>
          </div>
          {amount !== undefined && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#e2e8f0' }}>
                {parseFloat(formatEther(amount)).toFixed(4)}
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>ETH locked</div>
            </div>
          )}
        </div>
      )}

      {/* Deadline banner */}
      {deadline !== undefined && (
        <DeadlineBanner deadline={deadline as bigint} state={state} />
      )}

      {/* State timeline */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        marginBottom: 28, background: '#0c0c22', border: '1px solid #1a1a3e',
        borderRadius: 10, padding: '12px 16px',
      }}>
        {['Funded', 'Delivered?', 'Resolved'].map((label, i) => {
          const active = (i === 0 && state === 0) || (i === 1 && state === 1) || (i === 2 && (state === 2 || state === 3));
          return (
            <div key={label} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', margin: '0 auto 4px',
                  background: active ? '#6366f1' : state > i ? '#1a3a1a' : '#1a1a3e',
                  border: `2px solid ${active ? '#818cf8' : state > i ? '#4ade80' : '#2a2a5a'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12,
                }}>
                  {state > i || (i === 2 && (state === 2 || state === 3)) ? '✓' : i + 1}
                </div>
                <div style={{ fontSize: 10, color: active ? '#818cf8' : '#64748b' }}>{label}</div>
              </div>
              {i < 2 && (
                <div style={{ flex: 0.5, height: 2, background: '#1a1a3e', margin: '0 4px', marginBottom: 14 }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Parties */}
      <div style={{ background: '#0c0c22', border: '1px solid #1a1a3e', borderRadius: 10, padding: 16, marginBottom: 20 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
          Parties
        </div>
        {[
          { role: 'Buyer',   addr: buyer,   icon: '💰', desc: 'Locked the funds' },
          { role: 'Seller',  addr: seller,  icon: '📦', desc: 'Delivers goods/service' },
          { role: 'Arbiter', addr: arbiter, icon: '⚖️',  desc: 'Resolves disputes' },
        ].map(p => (
          <div key={p.role} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 0', borderBottom: p.role !== 'Arbiter' ? '1px solid #12122a' : 'none',
          }}>
            <span style={{ fontSize: 16 }}>{p.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: '#94a3b8', display: 'flex', gap: 6, alignItems: 'center' }}>
                <strong style={{ color: '#c4b5fd' }}>{p.role}</strong>
                <span style={{ color: '#3a3a5a' }}>·</span>
                <span>{p.desc}</span>
                {p.addr?.toLowerCase() === userAddr?.toLowerCase() && (
                  <span style={{ background: '#1a1a4a', color: '#818cf8', fontSize: 10, padding: '1px 6px', borderRadius: 10 }}>You</span>
                )}
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b', marginTop: 1 }}>
                {p.addr ?? '—'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Role loading state */}
      {isConnected && !buyer && (
        <div style={{ background: '#0c0c22', border: '1px solid #1a1a3e', borderRadius: 8, padding: '10px 14px', marginBottom: 20, fontSize: 13, color: '#64748b' }}>
          Loading contract data…
        </div>
      )}

      {/* Your role badge */}
      {myRole && (
        <div style={{
          background: '#0f0f28', border: '1px solid #2a2a5a',
          borderRadius: 8, padding: '10px 14px', marginBottom: 20,
          fontSize: 13, color: '#94a3b8',
        }}>
          You are the <strong style={{ color: '#818cf8' }}>{myRole}</strong> of this escrow.
          {myRole === 'Seller' && !deadlineExpired && ' Wait for the buyer to confirm delivery.'}
          {myRole === 'Seller' && deadlineExpired && state === 0 && (
            <span style={{ color: '#4ade80' }}> The deadline has passed — you can claim the funds below.</span>
          )}
        </div>
      )}

      {/* Actions */}
      {!isConnected && state >= 0 && state < 2 && (
        <div style={{ textAlign: 'center', padding: 20, marginBottom: 10 }}>
          <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12 }}>Connect your wallet to take action on this escrow.</div>
          <button
            onClick={() => openConnectModal?.()}
            style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)', color: 'white', padding: '11px 28px', fontSize: 14, fontWeight: 700, borderRadius: 10 }}
          >
            Connect Wallet
          </button>
        </div>
      )}

      {error && (
        <div style={{
          background: '#1a0a0a', border: '1px solid #7f1d1d',
          borderRadius: 8, padding: '10px 14px', marginBottom: 14,
          color: '#f87171', fontSize: 13,
        }}>
          {error.message.slice(0, 150)}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

        {/* Buyer: AWAITING */}
        {isBuyer && state === 0 && (
          <>
            <button
              onClick={() => write('confirmDelivery')}
              disabled={isPending || isConfirming}
              style={{
                padding: '14px 0', fontSize: 15,
                background: 'linear-gradient(135deg, #15803d, #16a34a)',
                color: 'white', borderRadius: 10,
              }}
            >
              {isPending || isConfirming ? 'Processing…' : '✅ Confirm Delivery — Release Funds to Seller'}
            </button>
            <button
              onClick={() => write('dispute')}
              disabled={isPending || isConfirming}
              style={{
                padding: '14px 0', fontSize: 15,
                background: '#1a0f00', color: '#fbbf24',
                border: '1px solid #78350f', borderRadius: 10,
              }}
            >
              {isPending || isConfirming ? 'Processing…' : '⚠️ Open Dispute'}
            </button>
            <div style={{ fontSize: 12, color: '#64748b', textAlign: 'center' }}>
              Disputing freezes funds and notifies the arbiter to investigate.
            </div>
          </>
        )}

        {/* Seller: deadline expired, still awaiting */}
        {isSeller && state === 0 && deadlineExpired && (
          <>
            <button
              onClick={() => write('claimAfterDeadline')}
              disabled={isPending || isConfirming}
              style={{
                padding: '14px 0', fontSize: 15,
                background: 'linear-gradient(135deg, #15803d, #16a34a)',
                color: 'white', borderRadius: 10, fontWeight: 700,
              }}
            >
              {isPending || isConfirming ? 'Processing…' : '⏰ Claim Funds — Deadline Passed'}
            </button>
            <div style={{ fontSize: 12, color: '#64748b', textAlign: 'center' }}>
              The buyer did not confirm or dispute within the deadline.
            </div>
          </>
        )}

        {/* Arbiter: DISPUTED */}
        {isArbiter && state === 1 && (
          <>
            <div style={{ fontSize: 13, color: '#fbbf24', marginBottom: 4, textAlign: 'center' }}>
              ⚠️ Dispute active — investigate and decide:
            </div>
            <button
              onClick={() => write('resolveDispute', [true])}
              disabled={isPending || isConfirming}
              style={{
                padding: '14px 0', fontSize: 15,
                background: 'linear-gradient(135deg, #15803d, #16a34a)',
                color: 'white', borderRadius: 10,
              }}
            >
              💰 Rule for Seller — Release Funds
            </button>
            <button
              onClick={() => write('resolveDispute', [false])}
              disabled={isPending || isConfirming}
              style={{
                padding: '14px 0', fontSize: 15,
                background: '#1a0a0a', color: '#f87171',
                border: '1px solid #7f1d1d', borderRadius: 10,
              }}
            >
              ↩️ Rule for Buyer — Refund ETH
            </button>
          </>
        )}

        {/* Arbiter: AWAITING — can force refund */}
        {isArbiter && state === 0 && (
          <button
            onClick={() => write('arbiterRefund')}
            disabled={isPending || isConfirming}
            style={{
              padding: '14px 0', fontSize: 15,
              background: '#0a0a1a', color: '#94a3b8',
              border: '1px solid #2a2a5a', borderRadius: 10,
            }}
          >
            ↩️ Refund Buyer (Emergency)
          </button>
        )}

        {/* Final states */}
        {state === 2 && (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
            <div style={{ fontWeight: 700, color: '#4ade80', fontSize: 16 }}>Escrow Complete</div>
            <div style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Funds have been released to the seller.</div>
          </div>
        )}
        {state === 3 && (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>↩️</div>
            <div style={{ fontWeight: 700, color: '#94a3b8', fontSize: 16 }}>Refunded</div>
            <div style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>ETH has been returned to the buyer.</div>
          </div>
        )}
      </div>
    </div>
  );
}
