import { useState } from 'react';

const CHARACTERS = [
  { id: 'vanguard', name_en: 'Vanguard', name_am: 'ጦረኛ' },
  { id: 'scout', name_en: 'Scout', name_am: 'አሳሽ' },
  { id: 'mystic', name_en: 'Mystic', name_am: 'ጠንቋይ' },
  { id: 'guardian', name_en: 'Guardian', name_am: 'ጠባቂ' },
  { id: 'merchant', name_en: 'Merchant', name_am: 'ነጋዴ' },
  { id: 'hunter', name_en: 'Hunter', name_am: 'አዳኝ' },
];

export function CharacterSelect({ onSelect }) {
  const [selected, setSelected] = useState('vanguard');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h3>Choose Character (ባህርይ ይምረጡ)</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {CHARACTERS.map(c => (
          <button
            key={c.id}
            onClick={() => setSelected(c.id)}
            style={{
              padding: '8px 12px',
              border: selected === c.id ? '2px solid var(--gold)' : '1px solid #555',
              background: selected === c.id ? '#333' : '#222',
              color: '#fff',
              cursor: 'pointer',
            }}
          >
            {c.name_am} — {c.name_en}
          </button>
        ))}
      </div>
      <button onClick={() => onSelect(selected)} style={{ padding: '8px 16px' }}>
        Confirm
      </button>
    </div>
  );
}