import { useGameStore } from '../store/gameStore';

export function CardOffer() {
  const offer = useGameStore(s => s.cardOffer);
  const playerId = useGameStore(s => s.playerId);
  const pickCard = useGameStore(s => s.pickCard);

  if (!offer) return null;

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
        <h2>{isChooser ? 'Choose a Card (ካርድ ምረጥ)' : 'Waiting for opponent…'}</h2>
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
                opacity: isChooser ? 1 : 0.6,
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