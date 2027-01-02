import { useTheme } from '../theme';
import { useT } from '../lang';
import { useState, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

const FIRST = ['ጀግና', 'ፈጣን', 'ደፋር', 'ብልህ', 'ኃያል', 'ዕድለኛ', 'ቀልደኛ', 'ኩሩ', 'ንቁ', 'ጎበዝ', 'ደስተኛ', 'ሚስጥራዊ'];
const SECOND = ['አንበሳ', 'ነብር', 'ንስር', 'ቀበሮ', 'ዝሆን', 'ጎሽ', 'ተኩላ', 'ዋልያ', 'ጭልፊት', 'ቀጭኔ', 'አዞ', 'ጉማሬ'];
const ERRORS_EN = {
  ROOM_NOT_FOUND: 'Room not found.', ROOM_FULL: 'The room is full.',
  GAME_STARTED: 'The game has already started.', NEED_AT_LEAST_2: 'You need at least 2 players.',
};
const pick = list => list[Math.floor(Math.random() * list.length)];
const ERRORS = {
  ROOM_NOT_FOUND: 'ክፍሉ አልተገኘም።', ROOM_FULL: 'ክፍሉ ሞልቷል።',
  GAME_STARTED: 'ጨዋታው ተጀምሯል።', NEED_AT_LEAST_2: 'ቢያንስ 2 ተጫዋች ያስፈልጋል።',
};

export function Lobby() {
  const theme = useTheme();
  const t = useT();
  const store = useGameStore();
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showLocal, setShowLocal] = useState(false);
  const [seats, setSeats] = useState(['', '']);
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
            {t('Room', 'ክፍል')}: <span style={{ color: 'var(--gold)' }}>{store.roomCode}</span>
          </h3>
          <button
            onClick={handleCopy}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid var(--gold)',
              background: copied ? '#2e7d32' : 'var(--panel2)',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: 13,
            }}
          >
            {copied ? t('Copied! ✓', 'ተቀድቷል! ✓') : t('Copy Code', 'ኮድ ይቅዱ')}
          </button>
        </div>

        <div>
          {t('Players', 'ተጫዋቾች')} ({store.players.length}):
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
            background: 'linear-gradient(135deg, var(--gold), var(--gold2))',
            color: '#1a1a1a',
            cursor: 'pointer',
          }}
        >
          {t('Start Game', 'ጨዋታ ይጀምሩ')}
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400 }}>
      <div style={{ background: 'var(--panel)', border: '1px solid #444', borderRadius: 10, padding: 12, lineHeight: 1.7 }}>
        <b>{t('This is Ludo with power cards! 🃏', 'ይህ ሉዶ ከኃይል ካርዶች ጋር ነው! 🃏')}</b>
        <div>{t('⭐ Land on a gold star to pick a card.', '⭐ ኳስዎ ወርቃማ ኮከብ ላይ ካረፈ ካርድ ይመርጣሉ።')}</div>
        <div>{t('💥 Cards help you or push opponents back.', '💥 ካርዶች ይረዱዎታል ወይም ጠላትን ወደኋላ ይመልሳሉ።')}</div>
        <div>{t('🎲 No six? Your chance of one keeps rising.', '🎲 6 ካላገኙ የማግኘት ዕድልዎ እየጨመረ ይሄዳል።')}</div>
        <div>{t('🏆 Get all 4 balls to the centre to win.', '🏆 4ቱንም ኳሶች መሃል ያስገቡ ያሸንፋሉ።')}</div>
      </div>
      {store.error && <div style={{ color: '#ff8a80' }}>{t(ERRORS_EN[store.error], ERRORS[store.error]) || store.error}</div>}

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span>🎨 {t('Look', 'ገጽታ')}:</span>
        {[['classic', t('Classic', 'መደበኛ')], ['candy', t('Candy', 'ከረሜላ')]].map(([name, label]) => (
          <button
            key={name}
            type="button"
            onClick={() => theme.setTheme(name)}
            style={{
              flex: 1, padding: 8, borderRadius: 8, cursor: 'pointer', color: '#fff', fontWeight: 'bold',
              border: theme.name === name ? '3px solid var(--gold)' : '1px solid #666', background: 'var(--panel2)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setName(`${pick(FIRST)} ${pick(SECOND)}`)}
        style={{ padding: 10, borderRadius: 8, border: '1px solid var(--gold)', background: 'var(--panel2)', color: '#fff', cursor: 'pointer' }}
      >
        🎲 {t('Random name', 'ስም ይፍጠሩልኝ')}
      </button>
      <input
        placeholder={t('Your name', 'ስምዎ')}
        value={name}
        onChange={e => setName(e.target.value)}
        style={{ padding: 10, borderRadius: 8, border: '1px solid #444', background: 'var(--panel)', color: '#fff' }}
      />

      <button
        onClick={() => store.createRoom(name || 'Player', 'vanguard')}
        style={{
          padding: '10px 16px',
          fontSize: 16,
          fontWeight: 'bold',
          borderRadius: 10,
          border: 'none',
          background: 'linear-gradient(135deg, var(--gold), var(--gold2))',
          color: '#1a1a1a',
          cursor: 'pointer',
        }}
      >
        {t('Create Room', 'ክፍል ይፍጠሩ')}
      </button>

      <button
        onClick={() => setShowLocal(!showLocal)}
        style={{ padding: 10, borderRadius: 10, border: '1px solid var(--gold)', background: 'var(--panel2)', color: '#fff', cursor: 'pointer', fontWeight: 'bold' }}
      >
        📱 {t('Play on this device', 'በዚህ ስልክ ይጫወቱ')}
      </button>
      {showLocal && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--panel)', border: '1px solid #444', borderRadius: 10, padding: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[2, 3, 4].map(n => (
              <button
                key={n}
                onClick={() => setSeats(Array.from({ length: n }, (_, i) => seats[i] || ''))}
                style={{
                  flex: 1, padding: 8, borderRadius: 8, cursor: 'pointer', color: '#fff',
                  border: '1px solid var(--gold)', background: seats.length === n ? '#8a6d00' : 'var(--panel2)',
                }}
              >
                {n} {t('players', 'ተጫዋች')}
              </button>
            ))}
          </div>
          {seats.map((seat, i) => (
            <input
              key={i}
              placeholder={`${t('Player', 'ተጫዋች')} ${i + 1}`}
              value={seat}
              onChange={e => setSeats(seats.map((x, j) => (j === i ? e.target.value : x)))}
              style={{ padding: 10, borderRadius: 8, border: '1px solid #444', background: 'var(--panel2)', color: '#fff' }}
            />
          ))}
          <button
            onClick={() => store.createLocal(seats.map(x => x.trim() || `${pick(FIRST)} ${pick(SECOND)}`))}
            style={{ padding: 10, borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 'bold', background: 'linear-gradient(135deg, var(--gold), var(--gold2))', color: '#1a1a1a' }}
          >
            {t('Start Game', 'ጨዋታ ይጀምሩ')}
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder={t('Room Code', 'የክፍል ኮድ')}
          value={joinCode}
          onChange={e => setJoinCode(e.target.value.toUpperCase())}
          style={{ padding: 10, flex: 1, borderRadius: 8, border: '1px solid #444', background: 'var(--panel)', color: '#fff' }}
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
          {t('Join', 'ይቀላቀሉ')}
        </button>
      </div>
    </div>
  );
}