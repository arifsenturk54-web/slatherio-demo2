import { useState, useRef, useEffect } from 'react';
import { Languages, Check } from 'lucide-react';
import { useI18n, LANGS } from '../lib/i18n';

export default function LangSwitcher({ compact = false }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-emerald-300 hover:bg-white/5 transition text-sm font-semibold"
        title="Language"
      >
        <span className="text-base leading-none">{LANGS[lang].flag}</span>
        {!compact && <span className="hidden sm:inline uppercase text-xs">{lang}</span>}
        <Languages size={15} className="opacity-70" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-44 rounded-xl glass border border-cyan-500/15 overflow-hidden z-50 shadow-xl">
          {Object.entries(LANGS).map(([code, { label, flag }]) => (
            <button
              key={code}
              onClick={() => { setLang(code); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition ${lang === code ? 'bg-emerald-400/15 text-emerald-300' : 'text-slate-300 hover:bg-white/5'}`}
            >
              <span className="text-base">{flag}</span>
              <span className="flex-1 text-left">{label}</span>
              {lang === code && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
