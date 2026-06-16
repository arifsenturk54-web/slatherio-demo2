import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../lib/i18n';
import LangSwitcher from '../components/LangSwitcher';
import { Gamepad2, Coins, ShoppingBag, ShieldCheck, Wallet, Zap } from 'lucide-react';

export default function Landing() {
  const { user } = useAuth();
  const { t } = useI18n();
  const features = [
    { icon: Gamepad2, title: 'Gerçek Zamanlı Çok Oyunculu', desc: 'Diğer oyuncularla aynı arenada kıvrıl, büyü ve hayatta kal.' },
    { icon: Coins, title: 'Yedikçe Kazan', desc: 'Yediğin her yem oyun parasına dönüşür. Ne kadar büyürsen o kadar zengin.' },
    { icon: ShoppingBag, title: 'Kostüm Marketi', desc: 'Kazandığın coinlerle özel yılan görünüşleri ve nadir skinler al.' },
    { icon: Wallet, title: 'Gerçek Ekonomi', desc: 'Oyun paranı gerçek bakiyeye çevir, kripto ile yatır ve çek.' },
    { icon: ShieldCheck, title: 'Anti-Cheat Koruması', desc: 'Sunucu taraflı doğrulama ile adil oyun garantisi.' },
    { icon: Zap, title: 'Otomatik Kripto Ödeme', desc: 'CoinPayments ile anında, otomatik onaylı yatırma ve çekim.' },
  ];
  return (
    <div className="min-h-screen grid-bg">
      <header className="max-w-7xl mx-auto px-5 h-20 flex items-center justify-between">
        <span className="font-display text-2xl font-black tracking-wider text-emerald-400 neon-text">NEON<span className="text-cyan-400">SERPENT</span></span>
        <div className="flex items-center gap-2">
          <LangSwitcher />
          <Link to={user ? '/app' : '/login'} className="btn-neon px-5 py-2.5 rounded-lg text-sm">{user ? t('landing.goPanel') : t('landing.signin')}</Link>
        </div>
      </header>
      <section className="max-w-5xl mx-auto px-5 pt-16 pb-24 text-center">
        <div className="inline-block mb-5 px-4 py-1.5 rounded-full glass text-cyan-300 text-xs font-bold tracking-widest uppercase">P2E • Slither Tarzı Çok Oyunculu Arena</div>
        <h1 className="font-display text-5xl md:text-7xl font-black leading-tight mb-6">
          <span className="text-emerald-400 neon-text">KIVRIL.</span>{' '}
          <span className="text-cyan-400 neon-text">YE.</span>{' '}
          <span className="text-pink-400 neon-text">KAZAN.</span>
        </h1>
        <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-10">
          Gerçek zamanlı yılan arenasında rakiplerini ye, oyun parası biriktir, marketten kostüm al ve kazancını kripto olarak çek. Tam otomatik ekonomi, hile koruması.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link to={user ? '/play' : '/login'} className="btn-neon px-8 py-4 rounded-xl text-lg font-display">{t('landing.cta')}</Link>
          <Link to={user ? '/market' : '/login'} className="px-8 py-4 rounded-xl text-lg font-display border border-cyan-400/30 text-cyan-300 hover:bg-cyan-400/10 transition">{t('landing.ctaMarket')}</Link>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 pb-28">
        <div className="grid md:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <div key={i} className="glass rounded-2xl p-6 hover:neon-border transition group">
              <div className="w-12 h-12 rounded-xl bg-emerald-400/10 flex items-center justify-center mb-4 group-hover:bg-emerald-400/20 transition">
                <f.icon className="text-emerald-400" size={24} />
              </div>
              <h3 className="font-display font-bold text-lg mb-2 text-slate-100">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-white/5 py-8 text-center text-slate-500 text-sm">
        NeonSerpent — Eğlence amaçlı demo P2E platformu. © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
