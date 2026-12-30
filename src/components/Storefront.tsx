import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye } from 'lucide-react';
import { GenderCategory, Product, ProductSize, ShippingConfig } from '../types/store';
import { formatARS } from '../data/initialData';
import { ScrollShowcase } from './ScrollShowcase';
import { FoundersCarousel } from './FoundersCarousel';
import { ShippingCalculator } from './ShippingCalculator';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface StorefrontProps {
  products: Product[];
  shippingConfig: ShippingConfig;
  introRevealed?: boolean;
  onReplayIntro?: () => void;
  onInspectProduct: (product: Product) => void;
  onAddToCart: (
    product: Product,
    size: ProductSize,
    colorIndex: number,
    origin?: { x: number; y: number }
  ) => void;
  onGoToAdmin: () => void;
}

export const Storefront: React.FC<StorefrontProps> = ({
  products,
  shippingConfig,
  introRevealed = true,
  onReplayIntro,
  onInspectProduct,
  onAddToCart,
  onGoToAdmin,
}) => {
  const [scrollY, setScrollY] = useState(0);
  const [heroMouse, setHeroMouse] = useState({ x: 0, y: 0 });
  const [genderFilter, setGenderFilter] = useState<'Todos' | GenderCategory>('Todos');
  const [cardColorSelection, setCardColorSelection] = useState<Record<string, number>>({});
  const [cardTilt, setCardTilt] = useState<
    Record<string, { rx: number; ry: number; mx: number; my: number }>
  >({});

  const catalogReveal = useScrollReveal(0.08);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const filteredCatalog = products.filter(
    (p) => genderFilter === 'Todos' || p.category === genderFilter
  );

  // Kinetic Hero Scroll Splits + Page-Turn Recede Choreography
  const heroProgress = Math.min(1, scrollY / 680);
  const heroScale = 1 + heroProgress * 0.14;
  const heroRecedeScale = 1 - heroProgress * 0.08;
  const heroDimOpacity = heroProgress * 0.68;
  const heroBlur = heroProgress * 3.5;
  const heroRadius = Math.round(heroProgress * 28);
  const heroParallaxY = heroProgress * 95;
  const leftSplitX = -heroProgress * 85;
  const rightSplitX = heroProgress * 85;
  const heroTextOpacity = Math.max(0, 1 - heroProgress * 1.45);
  const heroTextLift = -heroProgress * 42;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] transition-colors duration-300">
      {/* 1. STICKY PINNED MONUMENTAL HERO COVER (Recedes in depth as Page 2 glides over it!) */}
      <section
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          setHeroMouse({ x: nx * -14, y: ny * -10 });
        }}
        onMouseLeave={() => setHeroMouse({ x: 0, y: 0 })}
        className="sticky top-16 z-10 h-[calc(100vh-4rem)] overflow-hidden bg-[#040508]"
      >
        <div
          className="relative isolate flex h-full w-full flex-col justify-between overflow-hidden bg-[#040508] will-change-transform"
          style={{
            transform: `scale(${heroRecedeScale})`,
            borderRadius: `${heroRadius}px`,
            filter: heroBlur > 0.1 ? `blur(${heroBlur.toFixed(2)}px)` : 'none',
          }}
        >
          {/* Multi-depth Parallax Campaign Backdrop + Subtle Mouse Depth */}
          <div
            className="absolute inset-0 -z-20 transition-transform duration-700 ease-out will-change-transform"
            style={{
              transform: `translate3d(${heroMouse.x}px, ${heroParallaxY + heroMouse.y}px, 0) scale(${
                introRevealed ? heroScale + 0.03 : 1.16
              })`,
            }}
          >
            <img
              src="/images/hero-campaign.jpg"
              alt="Campaña DTX Performance"
              className="h-full w-full object-cover object-[center_16%] opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#040508]/65 via-[#040508]/18 to-[#040508]" />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 72% 58% at 50% 36%, transparent 25%, rgba(4, 5, 8, 0.72) 100%)',
              }}
            />
          </div>

          {/* Progressive Cinema Dimmer as Page 2 rises over the cover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[#040508]"
            style={{ opacity: heroDimOpacity }}
          />

          {/* Top Centered Emblem Crest */}
          <div
            className="relative z-10 flex justify-center pt-8 sm:pt-10"
            style={{ opacity: heroTextOpacity }}
          >
            <img
              src="/images/dtx-logo.png"
              alt="DTX"
              className="animate-hero-enter h-11 w-auto object-contain opacity-95 drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)] sm:h-14"
            />
          </div>

          {/* Center-Lower Monumental Typography & Actions */}
          <div
            className="relative z-10 mx-auto mt-auto flex w-full max-w-6xl flex-col items-center px-5 pb-20 text-center sm:px-8 sm:pb-24"
            style={{
              opacity: heroTextOpacity,
              transform: `translate3d(0, ${heroTextLift}px, 0)`,
            }}
          >
            <div className="animate-hero-enter flex flex-col items-center">
              <h1 className="font-display text-[3.2rem] leading-[0.88] font-bold tracking-[-0.03em] uppercase sm:text-7xl md:text-[5.75rem] lg:text-[7rem]">
                <span
                  className="dtx-chrome-text inline-block drop-shadow-[0_12px_34px_rgba(0,0,0,0.75)] will-change-transform"
                  style={{ transform: `translate3d(${leftSplitX}px, 0, 0)` }}
                >
                  ELÉVATE
                </span>
                <br />
                <span
                  className="inline-block drop-shadow-[0_12px_34px_rgba(0,0,0,0.75)] will-change-transform"
                  style={{ transform: `translate3d(${rightSplitX}px, 0, 0)` }}
                >
                  <span className="text-white">POR </span>
                  <span className="text-[#1BB3F5]">ENCIMA</span>
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-sm leading-relaxed text-zinc-200/90 sm:text-base">
                Indumentaria técnica de marca propia diseñada en Córdoba para entrenar al límite.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <a
                  href="#estudio-3d"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1BB3F5] px-8 py-3.5 text-xs font-bold tracking-[0.15em] text-[#040508] uppercase shadow-[0_0_30px_rgba(27,179,245,0.35)] transition hover:bg-[#4ec8ff]"
                >
                  Descubrir el Drop
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#coleccion"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/35 px-7 py-3.5 text-xs font-semibold tracking-[0.15em] text-white uppercase backdrop-blur-md transition hover:border-white/70 hover:bg-black/55"
                >
                  Ver catálogo
                </a>
              </div>
            </div>
          </div>

          {/* Minimal Editorial Corner Framing + Center Scroll Cue */}
          <div
            className="pointer-events-none absolute right-6 bottom-5 left-6 z-10 flex items-end justify-between text-[10px] font-semibold tracking-[0.26em] text-zinc-400/85 uppercase sm:right-10 sm:left-10"
            style={{ opacity: Math.max(0, 1 - heroProgress * 3) }}
          >
            <span className="hidden sm:inline">Córdoba · Argentina</span>

            <div className="mx-auto flex flex-col items-center gap-1.5 sm:mx-0">
              <span>Scroll</span>
              <div className="h-6 w-[1.5px] bg-white/20">
                <div className="animate-scroll-line h-full w-full bg-[#1BB3F5]" />
              </div>
            </div>

            <span className="hidden sm:inline">Hombres &amp; Mujeres</span>
          </div>
        </div>
      </section>

      {/* PAGE 2 ELEVATED CURTAIN SHEET (Glides cleanly UP over the receding Hero cover!) */}
      <div className="relative z-20 rounded-t-[28px] bg-[var(--bg-primary)] shadow-[0_-36px_95px_rgba(0,0,0,0.82)] transition-colors duration-300 sm:rounded-t-[38px]">
        {/* Crisp Cyan Architectural Rim Glow along top edge of the rising Page 2 sheet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-12 left-12 z-30 h-[2px] bg-gradient-to-r from-transparent via-[#1BB3F5]/80 to-transparent"
        />

      {/* 2. DUAL COUNTER-MOVING TYPOGRAPHIC RIBBONS */}
      <div className="overflow-hidden rounded-t-[28px] border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)] sm:rounded-t-[38px]">
        <div className="border-b border-[var(--border-subtle)] py-3">
          <div className="animate-dtx-marquee flex items-center gap-12 font-display text-xs font-bold tracking-[0.24em] text-[var(--text-primary)] uppercase">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center gap-12">
                <span>REMERA SPORT</span>
                <span className="text-[#1BB3F5]">/</span>
                <span>REMERA COMPREX</span>
                <span className="text-[#1BB3F5]">/</span>
                <span>TOP FÉNIX</span>
                <span className="text-[#1BB3F5]">/</span>
                <span>SHORT AERO PRO</span>
                <span className="text-[#1BB3F5]">/</span>
                <span>CALZA FÉNIX</span>
                <span className="text-[#1BB3F5]">/</span>
                <span>BUZO APEX</span>
                <span className="text-[#1BB3F5]">/</span>
                <span>MUSCULOSA TITAN</span>
                <span className="text-[#1BB3F5]">/</span>
              </div>
            ))}
          </div>
        </div>
        <div className="py-2.5">
          <div className="animate-dtx-marquee-reverse flex items-center gap-12 font-display text-[11px] font-medium tracking-[0.22em] text-[var(--text-muted)] uppercase">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center gap-12">
                <span>CÓRDOBA EN EL DÍA</span>
                <span>—</span>
                <span>ENVÍOS A TODO EL PAÍS</span>
                <span>—</span>
                <span>3 CUOTAS SIN INTERÉS</span>
                <span>—</span>
                <span>10% OFF TRANSFERENCIA</span>
                <span>—</span>
                <span>VISTA 3D EN PERCHA</span>
                <span>—</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. STICKY SCROLL 3-ACT GARMENT SHOWCASE (En Percha 3D | En Maniquí 3D | Foto HD) */}
      <ScrollShowcase
        products={products}
        onInspectProduct={onInspectProduct}
        onAddToCart={onAddToCart}
      />

      {/* 4. 4 FOUNDERS / SOCIOS EDITORIAL CAROUSEL */}
      <FoundersCarousel products={products} onInspectProduct={onInspectProduct} />

      {/* 5. MAGNETIC SPOTLIGHT LOOKBOOK CATALOG (7 Distinct Garments, Swatch Color Picker Inside Each Card) */}
      <section
        id="coleccion"
        ref={catalogReveal.ref}
        className={`relative py-24 sm:py-32 reveal-up ${catalogReveal.visible ? 'is-visible' : ''}`}
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
                Colección DTX
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Elegí el color directo desde cada prenda, pasá el cursor para ver la espalda o
                abrila en 3D interactivo.
              </p>
            </div>

            <div className="flex items-center gap-6">
              {(['Todos', 'Hombre', 'Mujer', 'Unisex'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGenderFilter(cat)}
                  className={`relative pb-1.5 text-sm font-semibold transition ${
                    genderFilter === cat
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat}
                  {genderFilter === cat && (
                    <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#1BB3F5]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((product, index) => {
              const colorIdx = cardColorSelection[product.id] ?? product.defaultColorIndex;
              const activeColor = product.colors[colorIdx] || product.colors[0];
              const frontSrc = activeColor.frontImage || product.image;
              const backSrc = activeColor.backImage || product.backImage;
              const tilt = cardTilt[product.id] || { rx: 0, ry: 0, mx: 50, my: 50 };

              return (
                <article
                  key={product.id}
                  style={{ transitionDelay: `${(index % 3) * 70}ms` }}
                  className="group"
                >
                  <div
                    onClick={() => onInspectProduct(product)}
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      const nx = (e.clientX - r.left) / r.width;
                      const ny = (e.clientY - r.top) / r.height;
                      setCardTilt((prev) => ({
                        ...prev,
                        [product.id]: {
                          rx: (0.5 - ny) * 5.5,
                          ry: (nx - 0.5) * 5.5,
                          mx: Math.round(nx * 100),
                          my: Math.round(ny * 100),
                        },
                      }));
                    }}
                    onMouseLeave={() =>
                      setCardTilt((prev) => ({
                        ...prev,
                        [product.id]: { rx: 0, ry: 0, mx: 50, my: 50 },
                      }))
                    }
                    style={
                      {
                        background: 'var(--garment-stage-bg)',
                        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                        '--mx': `${tilt.mx}%`,
                        '--my': `${tilt.my}%`,
                      } as React.CSSProperties
                    }
                    className="dtx-spotlight-card relative flex aspect-[4/5] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-8 transition-all duration-300 ease-out group-hover:border-[#1BB3F5]/60 group-hover:shadow-2xl"
                  >
                    {/* Front Image (Crisp logo-preserving colorway PNG) */}
                    <img
                      src={frontSrc}
                      alt={`${product.name} ${activeColor.name}`}
                      className="relative z-10 max-h-[84%] w-auto object-contain drop-shadow-[0_22px_32px_rgba(0,0,0,0.48)] transition duration-500 group-hover:scale-105 group-hover:opacity-0"
                    />
                    {/* Back Image Crossfade on Hover */}
                    <img
                      src={backSrc}
                      alt={`${product.name} espalda ${activeColor.name}`}
                      className="absolute z-10 max-h-[84%] w-auto object-contain opacity-0 drop-shadow-[0_22px_32px_rgba(0,0,0,0.48)] transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                    />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectProduct(product);
                      }}
                      className="absolute right-4 bottom-4 z-20 flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/92 px-4 py-1.5 text-xs font-semibold text-[var(--text-primary)] opacity-0 backdrop-blur-md transition duration-300 group-hover:opacity-100 hover:border-[#1BB3F5]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#1BB3F5]" />
                      Ver en 3D
                    </button>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-4">
                    <div>
                      <h3
                        onClick={() => onInspectProduct(product)}
                        className="cursor-pointer font-display text-xl font-bold text-[var(--text-primary)] transition group-hover:text-[#1BB3F5]"
                      >
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{product.subtitle}</p>
                      <div className="mt-3 flex items-center gap-2">
                        {product.colors.map((c, idx) => (
                          <button
                            key={c.name}
                            type="button"
                            title={c.name}
                            onClick={() =>
                              setCardColorSelection((prev) => ({ ...prev, [product.id]: idx }))
                            }
                            className={`h-4 w-4 rounded-full border-2 transition ${
                              idx === colorIdx
                                ? 'scale-115 border-[#1BB3F5]'
                                : 'border-[var(--border-strong)] hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                        <span className="ml-1 text-[11px] font-medium text-[var(--text-muted)]">
                          {activeColor.name}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-display text-xl font-bold text-[var(--text-primary)]">
                        {formatARS(product.price)}
                      </div>
                      <div className="text-[11px] font-medium text-emerald-500">3 cuotas s/i</div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. SHIPPING CALCULATOR */}
      <ShippingCalculator shippingConfig={shippingConfig} />

      {/* 8. FOOTER */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 sm:flex-row sm:px-8">
          <div className="flex items-center gap-4">
            <div className="rounded-lg bg-[#090B10] px-2.5 py-1">
              <img src="/images/dtx-logo.png" alt="DTX" className="h-7 w-auto object-contain" />
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Elévate por encima · Córdoba, Argentina
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs text-[var(--text-secondary)]">
            <span>Envíos a todo el país</span>
            <span>3 cuotas sin interés</span>
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
              >
                Ver intro
              </button>
            )}
            <button
              type="button"
              onClick={onGoToAdmin}
              className="font-semibold text-[#1BB3F5] hover:underline"
            >
              Panel Admin →
            </button>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
};
