import React, { useEffect, useRef, useState } from 'react';
import { ShoppingBag, LayoutDashboard, Store, Sun, Moon, Menu, X } from 'lucide-react';

interface NavbarProps {
  viewMode: 'store' | 'admin';
  onToggleView: (mode: 'store' | 'admin') => void;
  cartCount: number;
  cartBounceKey?: number;
  onOpenCart: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  viewMode,
  onToggleView,
  cartCount,
  cartBounceKey = 0,
  onOpenCart,
  theme,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0 && progressBarRef.current) {
        const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/88 backdrop-blur-md transition-colors duration-300">
      <div className="h-[2px] w-full bg-transparent">
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#1BB3F5] will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <button
          type="button"
          onClick={() => {
            onToggleView('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex items-center rounded-lg px-2 py-1 transition ${
            theme === 'light' ? 'bg-[#090B10]' : ''
          }`}
        >
          <img
            src="/images/dtx-logo.png"
            alt="DTX"
            className="h-8 w-auto object-contain"
          />
        </button>

        {viewMode === 'store' && (
          <nav className="hidden items-center gap-8 md:flex">
            <a
              href="#estudio-3d"
              className="text-xs font-semibold tracking-[0.14em] text-[var(--text-secondary)] uppercase transition hover:text-[var(--text-primary)]"
            >
              Lanzamiento
            </a>
            <a
              href="#socios"
              className="text-xs font-semibold tracking-[0.14em] text-[var(--text-secondary)] uppercase transition hover:text-[var(--text-primary)]"
            >
              Socios
            </a>
            <a
              href="#coleccion"
              className="text-xs font-semibold tracking-[0.14em] text-[var(--text-secondary)] uppercase transition hover:text-[var(--text-primary)]"
            >
              Colección
            </a>
            <a
              href="#envios"
              className="text-xs font-semibold tracking-[0.14em] text-[var(--text-secondary)] uppercase transition hover:text-[var(--text-primary)]"
            >
              Envíos
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Cambiar a Modo Celeste' : 'Cambiar a Modo Oscuro'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition hover:border-[#1BB3F5] hover:text-[var(--text-primary)]"
            aria-label="Cambiar tema celeste u oscuro"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onToggleView(viewMode === 'store' ? 'admin' : 'store')}
            className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              viewMode === 'admin'
                ? 'border-[#1BB3F5] bg-[#1BB3F5] text-[#050608]'
                : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[#1BB3F5]'
            }`}
          >
            {viewMode === 'store' ? (
              <>
                <LayoutDashboard className="h-3.5 w-3.5 text-[#1BB3F5]" />
                <span>Admin</span>
              </>
            ) : (
              <>
                <Store className="h-3.5 w-3.5" />
                <span>Tienda</span>
              </>
            )}
          </button>

          {viewMode === 'store' && (
            <button
              id="dtx-cart-button"
              key={`cart-${cartBounceKey}`}
              type="button"
              onClick={onOpenCart}
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[#1BB3F5] ${
                cartBounceKey > 0
                  ? 'animate-cart-pop border-[#1BB3F5] shadow-[0_0_20px_rgba(27,179,245,0.45)]'
                  : 'border-[var(--border-strong)]'
              }`}
              aria-label="Carrito"
            >
              {cartBounceKey > 0 && (
                <span
                  aria-hidden="true"
                  className="animate-cart-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[#1BB3F5]"
                />
              )}
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1BB3F5] px-1 text-[10px] font-bold text-[#050608]">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          {viewMode === 'store' && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--text-primary)] md:hidden"
              aria-label="Menú"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {mobileMenuOpen && viewMode === 'store' && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {[
              ['#estudio-3d', 'Lanzamiento'],
              ['#socios', 'Socios'],
              ['#coleccion', 'Colección'],
              ['#envios', 'Envíos'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
