import { useState, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

const FIRST = ['ጀግና', 'ፈጣን', 'ደፋር', 'ብልህ', 'ኃያል', 'ዕድለኛ', 'ቀልደኛ', 'ኩሩ', 'ንቁ', 'ጎበዝ', 'ደስተኛ', 'ሚስጥራዊ'];
const SECOND = ['አንበሳ', 'ነብር', 'ንስር', 'ቀበሮ', 'ዝሆን', 'ጎሽ', 'ተኩላ', 'ዋልያ', 'ጭልፊት', 'ቀጭኔ', 'አዞ', 'ጉማሬ'];
const pick = list => list[Math.floor(Math.random() * list.length)];
const ERRORS = {
  ROOM_NOT_FOUND: 'ክፍሉ አልተገኘም።', ROOM_FULL: 'ክፍሉ ሞልቷል።',
  GAME_STARTED: 'ጨዋታው ተጀምሯል።', NEED_AT_LEAST_2: 'ቢያንስ 2 ተጫዋች ያስፈልጋል።',
};

export function Lobby() {
  const store = useGameStore();
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const socket = store.socket;
    if (!socket) return;
    socket.on('room:players', (players) => useGameStore.setState({ players }));
    return () => socket.off('room:players');
  }, [store.socket]);

  const handleCopy = () => {
    if (!store.roomCode) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(store.roomCode).catch(() => {});
    } else {
      // plain http pages have no clipboard API
      const box = document.createElement('textarea');
      box.value = store.roomCode;
      document.body.appendChild(box);
      box.select();
      document.execCommand('copy');
      box.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (store.roomCode) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 440 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h3 style={{ margin: 0 }}>
            Room: <span style={{ color: '#ffd700' }}>{store.roomCode}</span>
          </h3>
          <button
            onClick={handleCopy}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #ffd700',
              background: copied ? '#2e7d32' : '#2a2a40',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: 13,
            }}
          >
            {copied ? 'Copied! ✓' : 'Copy Code'}
          </button>
        </div>

        <div>
          Players ({store.players.length}):
          <ul style={{ margin: '8px 0 0 0', paddingLeft: 20 }}>
            {store.players.map(p => (
              <li key={p.id}>{p.icon} {p.name}</li>
            ))}
          </ul>
        </div>

        <button
          onClick={() => store.startGame()}
          style={{
            padding: '10px 16px',
            fontSize: 16,
            fontWeight: 'bold',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
            color: '#1a1a1a',
            cursor: 'pointer',
          }}
        >
          Start Game (ጨዋታ ይጀምሩ)
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400 }}>
      <div style={{ background: '#1e1e2f', border: '1px solid #444', borderRadius: 10, padding: 12, lineHeight: 1.7 }}>
        <b>ይህ ሉዶ ከኃይል ካርዶች ጋር ነው! 🃏</b>
        <div>⭐ ኳስዎ ወርቃማ ኮከብ ላይ ካረፈ ካርድ ይመርጣሉ።</div>
        <div>💥 ካርዶች ይረዱዎታል ወይም ጠላትን ወደኋላ ይመልሳሉ።</div>
        <div>🎲 6 ካላገኙ የማግኘት ዕድልዎ እየጨመረ ይሄዳል።</div>
        <div>🏆 4ቱንም ኳሶች መሃል ያስገቡ ያሸንፋሉ።</div>
      </div>
      {store.error && <div style={{ color: '#ff8a80' }}>{ERRORS[store.error] || store.error}</div>}

      <button
        type="button"
        onClick={() => setName(`${pick(FIRST)} ${pick(SECOND)}`)}
        style={{ padding: 10, borderRadius: 8, border: '1px solid #ffd700', background: '#2a2a40', color: '#fff', cursor: 'pointer' }}
      >
        🎲 ስም ይፍጠሩልኝ
      </button>
      <input
        placeholder="Your name (ስምዎ)"
        value={name}
        onChange={e => setName(e.target.value)}
        style={{ padding: 10, borderRadius: 8, border: '1px solid #444', background: '#1e1e2f', color: '#fff' }}
      />

      <button
        onClick={() => store.createRoom(name || 'Player', 'vanguard')}
        style={{
          padding: '10px 16px',
          fontSize: 16,
          fontWeight: 'bold',
          borderRadius: 10,
          border: 'none',
          background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
          color: '#1a1a1a',
          cursor: 'pointer',
        }}
      >
        Create Room (ክፍል ይፍጠሩ)
      </button>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder="Room Code"
          value={joinCode}
          onChange={e => setJoinCode(e.target.value.toUpperCase())}
          style={{ padding: 10, flex: 1, borderRadius: 8, border: '1px solid #444', background: '#1e1e2f', color: '#fff' }}
        />
        <button
          onClick={() => store.joinRoom(joinCode, name || 'Player', 'vanguard')}
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#333',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          Join (ይቀላቀሉ)
        </button>
      </div>
    </div>
  );
}