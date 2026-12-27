import { useState, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { CharacterSelect } from './CharacterSelect';

export function Lobby() {
  const store = useGameStore();
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [char, setChar] = useState('vanguard');

  useEffect(() => {
    const socket = store.socket;
    if (!socket) return;
    socket.on('room:players', (players) => useGameStore.setState({ players }));
    return () => socket.off('room:players');
  }, [store.socket]);

  if (store.roomCode) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3>Room: <span style={{ color: '#ffd700' }}>{store.roomCode}</span></h3>
        <div>Players: {store.players.map(p => `${p.name} (${p.character})`).join(', ')}</div>
        <button onClick={() => store.startGame()} style={{ padding: '8px 16px' }}>
          Start Game (ጨዋታ ጀምር)
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400 }}>
      <input
        placeholder="Your name (ስምህ)"
        value={name}
        onChange={e => setName(e.target.value)}
        style={{ padding: 8 }}
      />
      <CharacterSelect onSelect={setChar} />
      <button
        onClick={() => store.createRoom(name || 'Player', char)}
        style={{ padding: '8px 16px' }}
      >
        Create Room (ክፍል ፍጠር)
      </button>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder="Room Code"
          value={joinCode}
          onChange={e => setJoinCode(e.target.value.toUpperCase())}
          style={{ padding: 8, flex: 1 }}
        />
        <button
          onClick={() => store.joinRoom(joinCode, name || 'Player', char)}
          style={{ padding: '8px 16px' }}
        >
          Join (ተቀላቀል)
        </button>
      </div>
    </div>
  );
}