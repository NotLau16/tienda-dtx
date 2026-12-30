import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, Sparkles } from 'lucide-react';
import { Product } from '../types/store';
import { formatARS } from '../data/initialData';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface FoundersCarouselProps {
  products: Product[];
  onInspectProduct: (product: Product) => void;
}

interface FounderSlide {
  index: string;
  name: string;
  role: string;
  bio: string;
  quote: string;
  wearingProductId: string;
  wearingColorName: string;
  silhouetteVariant: 'male-athletic' | 'female-sculpt' | 'male-broad' | 'male-hoodie';
  heightSpec: string;
  sizeWorn: string;
}

const FOUNDERS: FounderSlide[] = [
  {
    index: '01',
    name: 'Socio 01 · Dirección Creativa',
    role: 'Cofundador de DTX · Córdoba',
    bio: 'Impulsó la identidad visual y la estética minimalista de alto rendimiento de DTX desde el primer boceto en Córdoba.',
    quote:
      'Queríamos una remera de compresión que no parezca genérica ni se deforme a los tres lavados. La Comprex la testeo en cada sesión pesada.',
    wearingProductId: 'remera-comprex',
    wearingColorName: 'Bordó Fénix',
    silhouetteVariant: 'male-athletic',
    heightSpec: '1,82 m',
    sizeWorn: 'Talle L',
  },
  {
    index: '02',
    name: 'Socio 02 · Diseño & Moldería',
    role: 'Cofundadora de DTX · Desarrollo Textil',
    bio: 'Lidera la selección de telas técnicas 4-Way Stretch y la ergonomía de cada costura plana para entrenamiento real.',
    quote:
      'Diseñamos el Top Fénix pensando en sujeción real y espalda libre. Cuando entrenás al límite, la prenda tiene que acompañarte sin distraerte.',
    wearingProductId: 'top-fenix',
    wearingColorName: 'Bordó Fénix',
    silhouetteVariant: 'female-sculpt',
    heightSpec: '1,68 m',
    sizeWorn: 'Talle S',
  },
  {
    index: '03',
    name: 'Socio 03 · Performance & Fit',
    role: 'Cofundador de DTX · Pruebas en Gym',
    bio: 'Encargado de probar cada prototipo bajo fuerza, funcional y cardio exigente antes de aprobar la producción final.',
    quote:
      'La Remera Sport nació para quienes entrenan todos los días y buscan respirabilidad total con un corte raglan que calce limpio de hombros.',
    wearingProductId: 'remera-sport',
    wearingColorName: 'Negro Obsidian',
    silhouetteVariant: 'male-broad',
    heightSpec: '1,79 m',
    sizeWorn: 'Talle M',
  },
  {
    index: '04',
    name: 'Socio 04 · Operaciones & Comunidad',
    role: 'Cofundador de DTX · Logística Nacional',
    bio: 'Coordina la producción local, el despacho en el día en Córdoba y los envíos a atletas en las 24 provincias argentinas.',
    quote:
      'El Buzo Hoodie Apex representa el espíritu DTX fuera y dentro del gimnasio: gramaje real, calce impecable y calidad que se siente al tacto.',
    wearingProductId: 'buzo-apex',
    wearingColorName: 'Negro Obsidian',
    silhouetteVariant: 'male-hoodie',
    heightSpec: '1,84 m',
    sizeWorn: 'Talle XL',
  },
];

const FounderSilhouette: React.FC<{ variant: FounderSlide['silhouetteVariant'] }> = ({
  variant,
}) => {
  return (
    <svg
      viewBox="0 0 420 540"
      className="h-full w-full object-contain select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sil-body-${variant}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#090C12" />
          <stop offset="55%" stopColor="#05070B" />
          <stop offset="100%" stopColor="#020305" />
        </linearGradient>
        <linearGradient id={`sil-rim-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1BB3F5" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#94A3B8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#1BB3F5" stopOpacity="0.55" />
        </linearGradient>
        <filter id={`sil-glow-${variant}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="12" floodColor="#1BB3F5" floodOpacity="0.22" />
        </filter>
      </defs>

      {variant === 'male-athletic' && (
        <g filter={`url(#sil-glow-${variant})`}>
          {/* Sculpted athletic male torso + head silhouette */}
          <path
            d="M210 46
               C235 46 250 66 248 96
               C246 117 235 130 230 137
               L234 156
               C268 164 316 176 334 202
               C349 224 358 292 365 370
               C367 390 344 398 332 380
               L314 300
               L304 410
               L312 536
               L108 536
               L116 410
               L106 300
               L88 380
               C76 398 53 390 55 370
               C62 292 71 224 86 202
               C104 176 152 164 186 156
               L190 137
               C185 130 174 117 172 96
               C170 66 185 46 210 46 Z"
            fill={`url(#sil-body-${variant})`}
            stroke={`url(#sil-rim-${variant})`}
            strokeWidth="2.2"
          />
        </g>
      )}

      {variant === 'female-sculpt' && (
        <g filter={`url(#sil-glow-${variant})`}>
          {/* Sculpted athletic female silhouette with high ponytail */}
          <path
            d="M244 68 C264 72 276 92 270 120 C264 106 254 96 244 96 Z"
            fill={`url(#sil-body-${variant})`}
            stroke={`url(#sil-rim-${variant})`}
            strokeWidth="1.8"
          />
          <path
            d="M210 54
               C232 54 244 72 242 98
               C240 116 230 128 224 136
               L226 156
               C254 164 290 178 302 204
               C314 230 326 300 332 368
               C334 385 314 390 304 374
               L286 286
               C278 326 270 356 276 390
               C288 432 300 478 304 536
               L116 536
               C120 478 132 432 144 390
               C150 356 142 326 134 286
               L116 374
               C106 390 86 385 88 368
               C94 300 106 230 118 204
               C130 178 166 164 194 156
               L196 136
               C190 128 180 116 178 98
               C176 72 188 54 210 54 Z"
            fill={`url(#sil-body-${variant})`}
            stroke={`url(#sil-rim-${variant})`}
            strokeWidth="2.2"
          />
        </g>
      )}

      {variant === 'male-broad' && (
        <g filter={`url(#sil-glow-${variant})`}>
          {/* Confident arms-crossed athletic male silhouette */}
          <path
            d="M210 44
               C236 44 252 65 249 95
               C247 116 236 130 230 138
               L236 156
               C278 164 326 180 344 214
               C360 244 358 306 336 334
               L304 358
               L312 536
               L108 536
               L116 358
               L84 334
               C62 306 60 244 76 214
               C94 180 142 164 184 156
               L190 138
               C184 130 173 116 171 95
               C168 65 184 44 210 44 Z"
            fill={`url(#sil-body-${variant})`}
            stroke={`url(#sil-rim-${variant})`}
            strokeWidth="2.2"
          />
        </g>
      )}

      {variant === 'male-hoodie' && (
        <g filter={`url(#sil-glow-${variant})`}>
          {/* Structured boxy hoodie athletic silhouette */}
          <path
            d="M210 46
               C236 46 250 66 248 96
               C246 116 238 128 234 138
               C252 142 262 152 264 164
               C296 172 332 188 346 216
               C362 248 370 330 370 402
               C370 420 344 424 334 406
               L318 332
               L316 536
               L104 536
               L102 332
               L86 406
               C76 424 50 420 50 402
               C50 330 58 248 74 216
               C88 188 124 172 156 164
               C158 152 168 142 186 138
               C182 128 174 116 172 96
               C170 66 184 46 210 46 Z"
            fill={`url(#sil-body-${variant})`}
            stroke={`url(#sil-rim-${variant})`}
            strokeWidth="2.2"
          />
        </g>
      )}
    </svg>
  );
};

export const FoundersCarousel: React.FC<FoundersCarouselProps> = ({
  products,
  onInspectProduct,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const reveal = useScrollReveal(0.14);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % FOUNDERS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, activeIdx]);

  const activeFounder = FOUNDERS[activeIdx];
  const wornProduct =
    products.find((p) => p.id === activeFounder.wearingProductId) || products[0];

  const wornColor =
    wornProduct?.colors.find((c) => c.name === activeFounder.wearingColorName) ||
    wornProduct?.colors[0];
  const wornImage = wornColor?.frontImage || wornProduct?.image || '/images/comprex-front.png';

  const handlePrev = () => {
    setActiveIdx((prev) => (prev - 1 + FOUNDERS.length) % FOUNDERS.length);
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % FOUNDERS.length);
  };

  return (
    <section
      id="socios"
      ref={reveal.ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-24 sm:py-32"
    >
      {/* Subtle architectural motion SVG divider along top edge */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 2"
        preserveAspectRatio="none"
        className={`pointer-events-none absolute top-0 left-0 h-[2px] w-full ${
          reveal.visible ? 'is-visible' : ''
        }`}
      >
        <line
          x1="0"
          y1="1"
          x2="1200"
          y2="1"
          stroke="#1BB3F5"
          strokeOpacity="0.45"
          strokeWidth="2"
          className="dtx-svg-line"
        />
      </svg>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Header + Carousel Controls */}
        <div
          className={`flex flex-col justify-between gap-6 sm:flex-row sm:items-end reveal-up ${
            reveal.visible ? 'is-visible' : ''
          }`}
        >
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Los 4 socios detrás de DTX
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)] sm:text-base">
              Marca propia nacida en Córdoba. Cada socio viste, entrena y prueba las prendas que
              llevan nuestro sello.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="font-display text-sm font-bold tracking-widest text-[var(--text-muted)]">
              <span className="text-xl text-[var(--text-primary)]">{activeFounder.index}</span>
              <span className="mx-1.5 text-[#1BB3F5]">/</span>
              <span>04</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Socio anterior"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[#1BB3F5] hover:text-[#1BB3F5]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Siguiente socio"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[#1BB3F5] hover:text-[#1BB3F5]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Editorial Split Stage */}
        <div
          key={activeFounder.index}
          className="animate-founder-in mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
        >
          {/* Left: Large Portrait Silhouette Stage (Ready for Real Partner Photos) */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[#07090F] shadow-2xl">
              {/* Studio atmospheric cyan & silver backlight */}
              <div
                aria-hidden="true"
                className="animate-rim-pulse pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 64% 62% at 50% 42%, rgba(27, 179, 245, 0.24) 0%, rgba(104, 21, 35, 0.14) 44%, rgba(5, 7, 11, 0.96) 82%)',
                }}
              />

              {/* Subtle Giant Index Watermark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-6 font-display text-[7.5rem] leading-none font-bold tracking-tighter text-white/[0.04] select-none sm:text-[10rem]"
              >
                {activeFounder.index}
              </div>

              {/* Large Portrait Container */}
              <div className="relative flex h-[430px] items-end justify-center px-6 pt-8 sm:h-[540px]">
                <div className="h-full w-full max-w-[380px]">
                  <FounderSilhouette variant={activeFounder.silhouetteVariant} />
                </div>

                {/* Discreet Studio Photo Placeholder Note */}
                <div className="pointer-events-none absolute top-5 right-5 flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 text-[11px] font-medium text-zinc-300 backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-[#1BB3F5]" />
                  <span>Foto real del socio · Próximamente</span>
                </div>

                {/* Floating Worn Garment Card inside the Portrait */}
                {wornProduct && (
                  <button
                    type="button"
                    onClick={() => onInspectProduct(wornProduct)}
                    className="group absolute right-4 bottom-4 left-4 flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0A0E16]/88 p-3.5 text-left backdrop-blur-xl transition hover:border-[#1BB3F5]/70 sm:left-auto sm:w-[310px]"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className="flex h-16 w-14 shrink-0 items-center justify-center rounded-xl p-1.5"
                        style={{
                          background:
                            'radial-gradient(circle at 50% 45%, #2b3446 0%, #141a26 100%)',
                        }}
                      >
                        <img
                          src={wornImage}
                          alt={wornProduct.name}
                          className="max-h-full w-auto object-contain transition duration-300 group-hover:scale-110"
                        />
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold tracking-[0.16em] text-[#1BB3F5] uppercase">
                          Usa esta prenda
                        </div>
                        <div className="mt-0.5 font-display text-sm font-bold text-white">
                          {wornProduct.name}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {activeFounder.wearingColorName} · {activeFounder.sizeWorn}
                        </div>
                      </div>
                    </div>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition group-hover:bg-[#1BB3F5] group-hover:text-[#040508]">
                      <Eye className="h-3.5 w-3.5" />
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Founder Story & Worn Garment Spotlight */}
          <div className="flex flex-col justify-center lg:col-span-5">
            <div className="font-display text-xs font-bold tracking-[0.2em] text-[#1BB3F5] uppercase">
              {activeFounder.role}
            </div>

            <h3 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {activeFounder.name}
            </h3>

            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {activeFounder.bio}
            </p>

            <blockquote className="mt-6 border-l-2 border-[#1BB3F5] pl-5 text-base leading-relaxed font-medium text-[var(--text-primary)] italic sm:text-lg">
              “{activeFounder.quote}”
            </blockquote>

            <div className="mt-7 grid grid-cols-2 gap-4 border-y border-[var(--border-subtle)] py-5">
              <div>
                <div className="text-[11px] font-medium text-[var(--text-muted)] uppercase">
                  Referencia de calce
                </div>
                <div className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                  {activeFounder.heightSpec} · {activeFounder.sizeWorn}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[var(--text-muted)] uppercase">
                  Prenda elegida
                </div>
                <div className="mt-1 font-display text-base font-bold text-[#1BB3F5]">
                  {wornProduct?.name}
                </div>
              </div>
            </div>

            {wornProduct && (
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onInspectProduct(wornProduct)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1BB3F5] px-7 py-3.5 text-xs font-bold tracking-[0.14em] text-[#040508] uppercase transition hover:bg-[#4ec8ff]"
                >
                  Ver {wornProduct.name} en 3D
                  <ArrowRight className="h-4 w-4" />
                </button>
                <span className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {formatARS(wornProduct.price)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
