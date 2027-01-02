import { useLang } from '../lang';

export function LangButton() {
  const lang = useLang(s => s.lang);
  const toggle = useLang(s => s.toggle);
  return (
    <button
      onClick={toggle}
      style={{
        position: 'fixed', bottom: 14, right: 14, zIndex: 2100, padding: '10px 16px', borderRadius: 20,
        border: '1px solid var(--gold)', background: 'var(--panel2)', color: '#fff', cursor: 'pointer', fontWeight: 'bold',
      }}
    >
      🌐 {lang === 'am' ? 'English' : 'አማርኛ'}
    </button>
  );
}
