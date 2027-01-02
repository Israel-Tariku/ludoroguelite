import { useT } from '../lang';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';

const ICONS = {
  jump: '🚀', back: '🐌', roll: '🎲', min: '🍀', twice: '🔁', shield: '🛡️', haven: '⭐', foeRoll: '🕸️',
  foeBack: '👊', foeAll: '🌪️', nosix: '🚫', lead: '🏹', rally: '🚩', lag: '🤝', launch: '🚪',
};
const iconFor = (card) => (card.cond === 'luck' ? '🪙' : ICONS[card.fx?.[0].op] || '🃏');

const CARD_CSS = `
.hand { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; margin-top: 16px; }
.pc { --c: #4caf50; flex: 1 1 160px; max-width: 220px; min-height: 220px; display: flex; flex-direction: column;
  align-items: center; gap: 6px; padding: 14px; border: 2px solid var(--c); border-radius: 14px; color: #fff;
  background: linear-gradient(165deg, color-mix(in srgb, var(--c) 35%, var(--panel2)), #20202f 65%);
  box-shadow: 0 6px 16px rgba(0,0,0,.45); cursor: pointer; animation: deal .25s ease both; transition: transform .12s; }
.pc.rare { --c: #7c4dff; }
.pc.wild { --c: #ff8f00; box-shadow: 0 0 22px rgba(255,143,0,.45); }
.pc:not(:disabled):hover, .pc:not(:disabled):active { transform: translateY(-6px); }
.pc:disabled { cursor: default; opacity: .7; }
.pc-rarity { font-size: 10px; letter-spacing: .14em; text-transform: uppercase; background: var(--c); border-radius: 99px; padding: 2px 10px; }
.pc-icon { font-size: 44px; line-height: 1.2; }
.pc-text { font-size: 13px; opacity: .85; margin-top: auto; }
@keyframes deal { from { opacity: 0; transform: translateY(24px) rotate(-3deg); } }
@media (max-width: 520px) { .pc { flex-basis: 100%; max-width: none; min-height: 0; padding: 8px; gap: 3px; } .pc-icon { font-size: 26px; } }
`;

const RARITY_EN = { common: 'common', rare: 'rare', wild: 'wild' };
const RARITY_AM = { common: 'ተራ', rare: 'ብርቅ', wild: 'ኃያል' };

export function CardOffer() {
  const t = useT();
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
          background: 'var(--panel)', padding: 20, borderRadius: 16,
          maxWidth: 760, width: '100%', maxHeight: '92vh', overflowY: 'auto', color: '#fff',
        }}>
          <style>{CARD_CSS}</style>
          <h2 style={{ textAlign: 'center' }}>{isChooser ? t('Choose a card', 'ካርድ ይምረጡ') : t('Opponent is choosing…', 'ካርድ እየተመረጠ ነው…')}</h2>
          <div className="hand">
            {offer.cards.map((card, i) => (
              <button
                key={card.id}
                className={`pc ${card.rarity}`}
                style={{ animationDelay: `${i * 70}ms` }}
                disabled={!isChooser}
                onClick={() => pickCard(card.id)}
              >
                <span className="pc-rarity">{t(RARITY_EN[card.rarity], RARITY_AM[card.rarity])}</span>
                <span className="pc-icon">{iconFor(card)}</span>
                <strong>{t(card.name_en, card.name_am)}</strong>
                <span className="pc-text">{t(card.description_en, card.description_am)}</span>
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
              {t('Skip all', 'ሁሉንም ይተዉ')}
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
          background: 'var(--panel)', padding: 24, borderRadius: 12,
          maxWidth: 520, width: '100%', color: '#fff',
        }}>
          <h2>
            {isChooser
              ? t(`${pendingTarget.card?.name_en}: pick a target`, `${pendingTarget.card?.name_am}፦ ዒላማ ይምረጡ`)
              : t('Opponent is picking a target…', 'ዒላማ እየተመረጠ ነው…')}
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
                    background: 'var(--panel2)', color: '#fff',
                    border: `2px solid ${targetPlayer ? ({
                      red: '#e53935', green: '#43a047', yellow: '#fdd835', blue: '#1e88e5'
                    }[targetPlayer.color] || '#555') : '#555'}`,
                    cursor: isChooser ? 'pointer' : 'default',
                    opacity: isChooser ? 1 : 0.6,
                  }}
                >
                  {opt.label ? t(opt.labelEn, opt.label) : opt.name}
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
            <div style={{ fontSize: 13, opacity: 0.75, marginBottom: 4 }}>{chooser?.name} {t('picked', 'መርጠዋል')}</div>
            <div style={{ fontWeight: 'bold', fontSize: 18 }}>
              {t(card.name_en, card.name_am)} <span style={{ fontSize: 13, opacity: 0.75, fontWeight: 'normal' }}>• {t(RARITY_EN[card.rarity], RARITY_AM[card.rarity])}</span>
            </div>
            <div style={{ fontSize: 14 }}>{t(card.description_en, card.description_am)}</div>
          </>
        ) : (
          <div style={{ fontWeight: 'bold' }}>{chooser?.name} {t('skipped the card.', 'ካርዱን ትተዋል።')}</div>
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