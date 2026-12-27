import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';

export function CardOffer() {
  const offer = useGameStore(s => s.cardOffer);
  const pendingTarget = useGameStore(s => s.pendingTarget);
  const playerId = useGameStore(s => s.playerId);
  const pickCard = useGameStore(s => s.pickCard);
  const pickTarget = useGameStore(s => s.pickTarget);
  const lastResolved = useGameStore(s => s.lastCardResolved);
  const state = useGameStore(s => s.state);

  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (!lastResolved) return;
    setShowBanner(true);
    const t = setTimeout(() => setShowBanner(false), 5500);
    return () => clearTimeout(t);
  }, [lastResolved]);

  // 1. Card offer modal
  if (offer) {
    const isChooser = offer.playerId === playerId;
    return (
      <div style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
        display: 'grid', placeItems: 'center', zIndex: 1000, padding: 16,
      }}>
        <div style={{
          background: '#1e1e2f', padding: 24, borderRadius: 12,
          maxWidth: 700, width: '100%', color: '#fff',
        }}>
          <h2>{isChooser ? 'Choose a Card (ካርድ ምረጥ)' : 'Waiting for opponent to choose…'}</h2>
          <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
            {offer.cards.map(card => (
              <button
                key={card.id}
                disabled={!isChooser}
                onClick={() => pickCard(card.id)}
                style={{
                  flex: '1 1 200px', padding: 16, borderRadius: 8, textAlign: 'left',
                  background: '#2a2a40', color: '#fff',
                  border: `2px solid ${
                    card.rarity === 'wild' ? '#ff6d00' :
                    card.rarity === 'rare' ? '#7c4dff' : '#4caf50'
                  }`,
                  cursor: isChooser ? 'pointer' : 'default',
                  opacity: isChooser ? 1 : 0.65,
                }}
              >
                <div style={{ fontWeight: 'bold', fontSize: 16 }}>{card.name_en}</div>
                <div style={{ fontSize: 13, opacity: 0.8 }}>{card.name_am}</div>
                <div style={{ fontSize: 11, textTransform: 'uppercase', marginTop: 4 }}>
                  {card.rarity}
                </div>
                <div style={{ fontSize: 13, marginTop: 8 }}>{card.description_en}</div>
              </button>
            ))}
          </div>
          {isChooser && (
            <button
              onClick={() => pickCard(null)}
              style={{
                marginTop: 16, padding: '10px 20px', background: '#444',
                color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer',
              }}
            >
              Decline All (ሁሉንም ተወው)
            </button>
          )}
        </div>
      </div>
    );
  }

  // 2. Target picker modal
  if (pendingTarget) {
    const isChooser = pendingTarget.playerId === playerId;
    return (
      <div style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
        display: 'grid', placeItems: 'center', zIndex: 1000, padding: 16,
      }}>
        <div style={{
          background: '#1e1e2f', padding: 24, borderRadius: 12,
          maxWidth: 520, width: '100%', color: '#fff',
        }}>
          <h2>
            {isChooser
              ? `Pick a target for: ${pendingTarget.card?.name_en}`
              : 'Waiting for opponent to pick a target…'}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
            {pendingTarget.options.map(opt => {
              const targetPlayer = state?.players.find(p => p.id === (opt.playerId || opt.id));
              return (
                <button
                  key={opt.id}
                  disabled={!isChooser}
                  onClick={() => pickTarget(opt.id)}
                  style={{
                    padding: '12px 16px', borderRadius: 8, textAlign: 'left',
                    background: '#2a2a40', color: '#fff',
                    border: `2px solid ${targetPlayer ? ({
                      red: '#e53935', green: '#43a047', yellow: '#fdd835', blue: '#1e88e5'
                    }[targetPlayer.color] || '#555') : '#555'}`,
                    cursor: isChooser ? 'pointer' : 'default',
                    opacity: isChooser ? 1 : 0.6,
                  }}
                >
                  {opt.label || opt.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. Fading banner with FULL picked card details
  if (showBanner && lastResolved) {
    const chooser = state?.players.find(p => p.id === lastResolved.playerId);
    const card = lastResolved.card;
    const borderColor = card ? (
      card.rarity === 'wild' ? '#ff6d00' :
      card.rarity === 'rare' ? '#7c4dff' : '#4caf50'
    ) : '#888';

    return (
      <div style={{
        position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
        background: 'rgba(30,30,47,0.96)', color: '#fff',
        padding: '16px 24px', borderRadius: 12,
        border: `2px solid ${borderColor}`,
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        zIndex: 1100,
        maxWidth: 480,
        width: 'calc(100% - 32px)',
        animation: 'fadeBanner 5.5s ease forwards',
        pointerEvents: 'none',
      }}>
        {card ? (
          <>
            <div style={{ fontSize: 13, opacity: 0.75, marginBottom: 4 }}>
              {chooser?.name || 'Player'} picked
            </div>
            <div style={{ fontWeight: 'bold', fontSize: 18 }}>
              {card.name_en} <span style={{ fontSize: 13, opacity: 0.75, fontWeight: 'normal' }}>• {card.rarity}</span>
            </div>
            <div style={{ fontSize: 14, opacity: 0.85, marginBottom: 8 }}>{card.name_am}</div>
            <div style={{ fontSize: 14 }}>{card.description_en}</div>
            <div style={{ fontSize: 13, opacity: 0.75, marginTop: 4 }}>{card.description_am}</div>
          </>
        ) : (
          <div style={{ fontWeight: 'bold' }}>
            {chooser?.name || 'Player'} declined the card.
          </div>
        )}
        <style>{`
          @keyframes fadeBanner {
            0%   { opacity: 0; transform: translate(-50%, -12px); }
            8%   { opacity: 1; transform: translate(-50%, 0); }
            85%  { opacity: 1; transform: translate(-50%, 0); }
            100% { opacity: 0; transform: translate(-50%, -8px); }
          }
        `}</style>
      </div>
    );
  }

  return null;
}