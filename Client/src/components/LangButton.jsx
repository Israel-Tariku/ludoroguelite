import { useLang } from '../lang';

export function LangButton() {
  const lang = useLang(s => s.lang);
  const toggle = useLang(s => s.toggle);
  return (
    <button
      onClick={toggle}
      style={{
        position: 'fixed', bottom: 14, right: 14, zIndex: 2100, padding: '10px 16px', borderRadius: 20,
        border: '1px solid #e0b84c', background: '#2a2a40', color: '#fff', cursor: 'pointer', fontWeight: 'bold',
      }}
    >
      🌐 {lang === 'am' ? 'English' : 'አማርኛ'}
    </button>
  );
}
