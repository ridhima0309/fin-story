import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { DisplayUnit } from '../lib/format';

interface NavbarProps {
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
}

const NAV_LINKS = [
  { href: '#overview', label: 'Overview' },
  { href: '#history', label: 'Company History' },
  { href: '#performance', label: 'Financial Performance' },
  { href: '#data-issues', label: 'Data Issues' },
  { href: '#insights', label: 'Insights' },
];

export function Navbar({ unit, onUnitChange }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState('#overview');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
      const ids = NAV_LINKS.map((l) => l.href.slice(1));
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 130) current = id;
        }
      }
      setActiveId(`#${current}`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = () => setMobileOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_12px_rgba(11,31,58,0.06)]'
          : 'bg-[#0B1F3A] border-b border-white/10'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo */}
          <a
            href="#overview"
            className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-lg font-display text-sm font-bold tracking-tight transition-colors ${
                scrolled
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-blue-500 text-white'
              }`}
            >
              TP
            </span>
            <div className="flex flex-col leading-tight">
              <span
                className={`font-display text-sm font-bold tracking-tight transition-colors ${
                  scrolled ? 'text-[#0B1F3A]' : 'text-white'
                }`}
              >
                Tarangini Packaging
              </span>
              <span
                className={`text-[11px] font-medium transition-colors ${
                  scrolled ? 'text-slate-500' : 'text-blue-200/80'
                }`}
              >
                Financial Intelligence Brief
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = activeId === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    scrolled
                      ? active
                        ? 'text-[#0B1F3A] bg-slate-100'
                        : 'text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-50'
                      : active
                        ? 'text-white bg-white/12'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Right Controls: Unit Toggle + Mobile Button */}
          <div className="flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Currency display unit"
              className={`hidden sm:inline-flex items-center rounded-lg p-0.5 border text-xs font-medium transition-colors ${
                scrolled
                  ? 'bg-slate-100 border-slate-200'
                  : 'bg-white/10 border-white/15'
              }`}
            >
              {(['lakhs', 'crores'] as DisplayUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    unit === u
                      ? scrolled
                        ? 'bg-white text-[#0B1F3A] shadow-xs font-semibold'
                        : 'bg-white text-[#0B1F3A] shadow-xs font-semibold'
                      : scrolled
                        ? 'text-slate-600 hover:text-[#0B1F3A]'
                        : 'text-slate-200 hover:text-white'
                  }`}
                >
                  ₹ {u === 'lakhs' ? 'Lakhs' : 'Crores'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={`lg:hidden inline-flex items-center justify-center rounded-lg p-2 transition-colors cursor-pointer ${
                scrolled
                  ? 'text-[#0B1F3A] hover:bg-slate-100'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={`lg:hidden border-t px-4 pt-3 pb-5 space-y-2 ${
            scrolled
              ? 'bg-white border-slate-200'
              : 'bg-[#091A32] border-white/10'
          }`}
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={handleLinkClick}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                scrolled
                  ? 'text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]'
                  : 'text-slate-100 hover:bg-white/10'
              }`}
            >
              {link.label}
            </a>
          ))}
          <a
            href="#methodology"
            onClick={handleLinkClick}
            className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              scrolled
                ? 'text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]'
                : 'text-slate-100 hover:bg-white/10'
            }`}
          >
            Methodology &amp; Audit
          </a>
          <div className="pt-2 border-t border-slate-500/20 flex items-center justify-between px-3">
            <span className={`text-xs font-medium ${scrolled ? 'text-slate-500' : 'text-slate-300'}`}>
              Display Unit
            </span>
            <div className="inline-flex rounded-lg p-0.5 bg-slate-200/20 border border-slate-400/20 text-xs font-medium">
              {(['lakhs', 'crores'] as DisplayUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-3 py-1 rounded-md cursor-pointer ${
                    unit === u
                      ? 'bg-white text-[#0B1F3A] font-semibold'
                      : scrolled
                        ? 'text-slate-600'
                        : 'text-slate-200'
                  }`}
                >
                  ₹ {u === 'lakhs' ? 'Lakhs' : 'Crores'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
