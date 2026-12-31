import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ZoomIn,
  ZoomOut,
  Box,
  Image as ImageIcon,
} from 'lucide-react';
import { Product, ProductSize } from '../types/store';
import { formatARS } from '../data/initialData';
import { Realistic360Viewer } from './Realistic360Viewer';

interface ScrollShowcaseProps {
  products: Product[];
  onInspectProduct: (product: Product) => void;
  onAddToCart: (
    product: Product,
    size: ProductSize,
    colorIndex: number,
    origin?: { x: number; y: number }
  ) => void;
}

const SIZES: ProductSize[] = ['S', 'M', 'L', 'XL'];

const PRELOAD_SHOWCASE_MODELS: Array<'sport' | 'comprex' | 'top-fenix'> = [
  'sport',
  'comprex',
  'top-fenix',
];

const ACTS = [
  {
    id: 'remera-sport',
    number: '01',
    watermark: 'SPORT',
    headline: 'Respirabilidad sin fricción.',
    detail:
      'Micro-mesh Dry-Fit con mangas raglan anatómicas para liberar el rango completo de hombros y espalda.',
  },
  {
    id: 'remera-comprex',
    number: '02',
    watermark: 'COMPREX',
    headline: 'Ajuste de segunda piel.',
    detail:
      'Compresión elástica 4-Way Stretch con costuras planas reforzadas que acompañan cada serie de fuerza.',
  },
  {
    id: 'top-fenix',
    number: '03',
    watermark: 'FÉNIX',
    headline: 'Sujeción y libertad total.',
    detail:
      'Espalda abierta con doble bretel cruzado en X y banda inferior acanalada de sujeción firme.',
  },
];

export const ScrollShowcase: React.FC<ScrollShowcaseProps> = ({
  products,
  onInspectProduct,
  onAddToCart,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [stageMode, setStageMode] = useState<'3d' | 'photo'>('3d');
  const [showBack, setShowBack] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 45 });
  const [colorSelections, setColorSelections] = useState<Record<string, number>>({});
  const [sizeSelection, setSizeSelection] = useState<ProductSize>('M');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Zero-re-render 60FPS scroll choreography (only updates React state when Act 01/02/03 actually switches!)
  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const stickyOffset = 64;
      const scrollable = el.offsetHeight - (window.innerHeight - stickyOffset);
      if (scrollable <= 0) return;

      const progress = Math.min(1, Math.max(0, (stickyOffset - rect.top) / scrollable));

      if (watermarkRef.current) {
        const shift = (progress - 0.5) * -180;
        watermarkRef.current.style.transform = `translate3d(${shift.toFixed(1)}px, -50%, 0)`;
      }
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${Math.max(0.08, progress).toFixed(3)})`;
      }

      const nextIdx = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
      setActiveIdx((prev) => {
        if (prev !== nextIdx) {
          setZoomed(false);
          return nextIdx;
        }
        return prev;
      });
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

  const jumpToAct = (idx: number) => {
    setActiveIdx(idx);
    setShowBack(false);
    setZoomed(false);
    const el = sectionRef.current;
    if (!el) return;
    const stickyOffset = 64;
    const scrollable = Math.max(0, el.offsetHeight - (window.innerHeight - stickyOffset));
    const targetTop =
      el.offsetTop - stickyOffset + scrollable * (idx === 0 ? 0.04 : idx === 1 ? 0.5 : 0.92);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  const activeAct = ACTS[activeIdx];
  const activeProduct = products.find((p) => p.id === activeAct.id) || products[0];
  if (!activeProduct) return null;

  const colorIdx = colorSelections[activeProduct.id] ?? activeProduct.defaultColorIndex;
  const activeColor = activeProduct.colors[colorIdx] || activeProduct.colors[0];
  const currentStock = activeProduct.stock[sizeSelection] ?? 0;

  const handleAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (currentStock <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onAddToCart(activeProduct, sizeSelection, colorIdx, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  };

  return (
    <section
      id="estudio-3d"
      ref={sectionRef}
      className="relative h-[300vh] rounded-t-[28px] border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] sm:rounded-t-[38px]"
    >
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-center overflow-x-clip py-3 lg:py-0">
        {/* Giant Kinetic Scroll Watermark */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          style={{ transform: 'translate3d(90px, -50%, 0)' }}
          className="pointer-events-none absolute top-1/2 left-0 w-full select-none whitespace-nowrap text-center font-display text-[18vw] font-bold tracking-tighter text-[var(--text-primary)] opacity-[0.035] will-change-transform"
        >
          {activeAct.watermark} · DTX · {activeAct.watermark}
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-8">
          {/* Top Act Progress Stepper (compact on mobile, spacious on desktop) */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 lg:mb-6 lg:gap-4 lg:pb-4">
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start sm:gap-8 lg:gap-10">
              {ACTS.map((act, idx) => {
                const prod = products.find((p) => p.id === act.id);
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => jumpToAct(idx)}
                    className={`relative flex items-baseline gap-1.5 pb-1.5 text-left transition lg:gap-2 lg:pb-2 ${
                      isActive
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-display text-[11px] font-bold text-[#1BB3F5] lg:text-xs">
                      {act.number}
                    </span>
                    <span className="font-display text-xs font-bold sm:text-sm lg:text-base">
                      {prod?.name || act.watermark}
                    </span>
                    {isActive && (
                      <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#1BB3F5]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full items-center gap-2.5 md:w-auto">
              <span className="text-[11px] text-[var(--text-muted)] lg:text-xs">
                Scroll para recorrer
              </span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)] md:w-28 md:flex-none">
                <div
                  ref={progressFillRef}
                  className="h-full w-full origin-left rounded-full bg-[#1BB3F5] will-change-transform"
                  style={{ transform: 'scaleX(0.08)' }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-3.5 sm:gap-6 lg:grid-cols-12 lg:gap-12">
            {/* Left: Triple-Mode Stage (En Percha 3D | En Maniquí 3D | Foto HD) */}
            <div className="lg:col-span-7">
              <div className="relative">
                <div className="absolute top-4 right-4 z-30 inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/92 p-1 shadow-lg backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setStageMode('3d')}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                      stageMode === '3d'
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Box className="h-3 w-3" />
                    3D Percha
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageMode('photo')}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                      stageMode === 'photo'
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <ImageIcon className="h-3 w-3" />
                    Foto HD
                  </button>
                </div>

                {stageMode === '3d' ? (
                  <Realistic360Viewer
                    modelType={activeProduct.model3d}
                    colorHex={activeColor.hex}
                    alt={activeProduct.name}
                    preloadModels={PRELOAD_SHOWCASE_MODELS}
                  />
                ) : (
                  <div
                    onClick={() => setZoomed((v) => !v)}
                    onMouseMove={(e) => {
                      if (!zoomed) return;
                      const r = e.currentTarget.getBoundingClientRect();
                      setZoomOrigin({
                        x: Math.max(12, Math.min(88, ((e.clientX - r.left) / r.width) * 100)),
                        y: Math.max(12, Math.min(88, ((e.clientY - r.top) / r.height) * 100)),
                      });
                    }}
                    style={{ background: 'var(--garment-stage-bg)' }}
                    className={`relative flex h-[38dvh] min-h-[250px] max-h-[340px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-4 sm:h-[44dvh] sm:max-h-[420px] sm:p-8 lg:h-[560px] lg:max-h-none lg:p-10 ${
                      zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                    }`}
                  >
                    {ACTS.map((act, idx) => {
                      const p = products.find((item) => item.id === act.id);
                      if (!p) return null;
                      const isCurrent = idx === activeIdx;
                      const cIdx = colorSelections[p.id] ?? p.defaultColorIndex;
                      const cObj = p.colors[cIdx] || p.colors[0];
                      const imgSrc = showBack
                        ? cObj.backImage || p.backImage
                        : cObj.frontImage || p.image;

                      return (
                        <img
                          key={`${p.id}-${cObj.name}-${showBack ? 'b' : 'f'}`}
                          src={imgSrc}
                          alt={p.name}
                          draggable={false}
                          style={{
                            transformOrigin: zoomed
                              ? `${zoomOrigin.x}% ${zoomOrigin.y}%`
                              : '50% 50%',
                            transform: isCurrent
                              ? zoomed
                                ? 'scale(2.3)'
                                : 'scale(1)'
                              : idx < activeIdx
                              ? 'translateY(-28px) scale(0.92)'
                              : 'translateY(28px) scale(0.92)',
                          }}
                          className={`absolute max-h-[84%] w-auto object-contain drop-shadow-[0_28px_38px_rgba(0,0,0,0.45)] transition-all duration-700 ease-out ${
                            isCurrent ? 'opacity-100 z-10' : 'pointer-events-none opacity-0 z-0'
                          }`}
                        />
                      );
                    })}

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/90 p-1 shadow-xl backdrop-blur-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowBack(false);
                          setZoomed(false);
                        }}
                        className={`rounded-full px-4 py-1 text-xs font-medium transition ${
                          !showBack
                            ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Frente
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowBack(true);
                          setZoomed(false);
                        }}
                        className={`rounded-full px-4 py-1 text-xs font-medium transition ${
                          showBack
                            ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Espalda
                      </button>
                      <div className="mx-0.5 h-3.5 w-px bg-[var(--border-subtle)]" />
                      <button
                        type="button"
                        onClick={() => setZoomed((v) => !v)}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                          zoomed
                            ? 'bg-[#1BB3F5] text-[#050608]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {zoomed ? (
                          <ZoomOut className="h-3.5 w-3.5" />
                        ) : (
                          <ZoomIn className="h-3.5 w-3.5" />
                        )}
                        <span>Textura</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Dynamic Product Story + Instant Buy */}
            <div
              key={activeProduct.id}
              className="animate-act-swap flex flex-col justify-center lg:col-span-5 lg:pl-4"
            >
              <div className="flex items-baseline justify-between gap-2 lg:block">
                <div>
                  <div className="font-display text-[11px] font-bold tracking-[0.2em] text-[#1BB3F5] uppercase lg:text-xs">
                    {activeAct.number} · {activeProduct.category}
                  </div>
                  <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:mt-2 lg:text-4xl">
                    {activeProduct.name}
                  </h2>
                </div>

                {/* Mobile inline price next to title to keep sticky card compact */}
                <div className="text-right lg:hidden">
                  <div className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {formatARS(activeProduct.price)}
                  </div>
                  <div className="text-[10px] font-medium text-emerald-500">3 cuotas s/i</div>
                </div>
              </div>

              <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)] sm:text-sm lg:mt-1 lg:text-base">
                {activeAct.headline}
              </p>
              <p className="mt-2 hidden text-sm leading-relaxed text-[var(--text-secondary)] lg:block">
                {activeAct.detail}
              </p>

              <div className="mt-5 hidden items-baseline gap-3 lg:flex">
                <span className="font-display text-3xl font-bold text-[var(--text-primary)]">
                  {formatARS(activeProduct.price)}
                </span>
                {activeProduct.compareAtPrice && (
                  <span className="text-sm text-[var(--text-muted)] line-through">
                    {formatARS(activeProduct.compareAtPrice)}
                  </span>
                )}
              </div>
              <p className="mt-1 hidden text-xs font-medium text-emerald-500 lg:block">
                3 cuotas sin interés de {formatARS(Math.round(activeProduct.price / 3))} · 10% OFF
                transferencia
              </p>

              {/* Colors */}
              <div className="mt-3 flex items-center justify-between lg:mt-6">
                <div className="flex items-center gap-2.5">
                  {activeProduct.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      title={c.name}
                      onClick={() =>
                        setColorSelections((prev) => ({ ...prev, [activeProduct.id]: idx }))
                      }
                      className={`h-6 w-6 rounded-full border-2 transition lg:h-7 lg:w-7 ${
                        idx === colorIdx
                          ? 'scale-110 border-[#1BB3F5]'
                          : 'border-[var(--border-strong)] hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                  <span className="ml-1 text-xs font-medium text-[var(--text-secondary)]">
                    {activeColor.name}
                  </span>
                </div>
              </div>

              {/* Sizes */}
              <div className="mt-3 grid grid-cols-4 gap-2 lg:mt-5">
                {SIZES.map((sz) => {
                  const out = (activeProduct.stock[sz] ?? 0) <= 0;
                  const active = sizeSelection === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={out}
                      onClick={() => setSizeSelection(sz)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition lg:py-2.5 lg:text-sm ${
                        out
                          ? 'cursor-not-allowed border-[var(--border-subtle)] text-[var(--text-muted)] opacity-40 line-through'
                          : active
                          ? 'border-[#1BB3F5] bg-[#1BB3F5]/15 text-[var(--text-primary)]'
                          : 'border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[#1BB3F5]/60'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 flex gap-2.5 lg:mt-6">
                <button
                  type="button"
                  disabled={currentStock <= 0}
                  onClick={handleAdd}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-xs font-bold tracking-[0.14em] uppercase transition lg:py-3.5 ${
                    currentStock <= 0
                      ? 'cursor-not-allowed bg-zinc-700 text-zinc-400'
                      : addedFeedback
                      ? 'bg-emerald-500 text-white'
                      : 'bg-[#1BB3F5] text-[#050608] hover:bg-[#4ec8ff]'
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4" />
                      Agregado
                    </>
                  ) : (
                    `Agregar · ${sizeSelection}`
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onInspectProduct(activeProduct)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#1BB3F5] lg:px-5 lg:py-3.5"
                >
                  Detalle
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
