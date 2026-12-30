import React, { useState, useEffect } from 'react';
import { X, Check, Ruler, Truck, ShieldCheck, Box, Image as ImageIcon } from 'lucide-react';
import { Product, ProductSize } from '../types/store';
import { formatARS } from '../data/initialData';
import { Realistic360Viewer } from './Realistic360Viewer';

interface Product3DModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    size: ProductSize,
    colorIndex: number,
    origin?: { x: number; y: number }
  ) => void;
}

const SIZES: ProductSize[] = ['S', 'M', 'L', 'XL'];

const SIZE_GUIDE = [
  { size: 'S', chest: '88–94 cm', waist: '72–78 cm' },
  { size: 'M', chest: '95–102 cm', waist: '79–85 cm' },
  { size: 'L', chest: '103–110 cm', waist: '86–93 cm' },
  { size: 'XL', chest: '111–118 cm', waist: '94–102 cm' },
];

export const Product3DModal: React.FC<Product3DModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [photoSide, setPhotoSide] = useState<'front' | 'back'>('front');
  const [colorIdx, setColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ProductSize>('M');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (product) {
      setColorIdx(product.defaultColorIndex);
      setShowSizeGuide(false);
      setPhotoSide('front');
      const firstAvailable = SIZES.find((s) => product.stock[s] > 0) || 'M';
      setSelectedSize(firstAvailable);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [product]);

  if (!product) return null;

  const activeColor = product.colors[colorIdx] || product.colors[0];
  const currentSizeStock = product.stock[selectedSize] ?? 0;
  const activePhotoSrc =
    photoSide === 'back'
      ? activeColor.backImage || product.backImage
      : activeColor.frontImage || product.image;

  const handleAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (currentSizeStock <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onAddToCart(product, selectedSize, colorIdx, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md overscroll-contain"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative p-5 lg:col-span-7">
            <div className="absolute top-8 right-8 z-20 inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/92 p-1 shadow-lg backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                  viewMode === '3d'
                    ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Box className="h-3 w-3" />
                3D Percha
              </button>
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                  viewMode === 'photo'
                    ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ImageIcon className="h-3 w-3" />
                Foto HD
              </button>
            </div>

            {viewMode === '3d' ? (
              <Realistic360Viewer
                modelType={product.model3d}
                colorHex={activeColor.hex}
                alt={product.name}
                compact
              />
            ) : (
              <div
                style={{ background: 'var(--garment-stage-bg)' }}
                className="relative flex h-[400px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] p-8 sm:h-[470px]"
              >
                <img
                  src={activePhotoSrc}
                  alt={product.name}
                  className="max-h-[84%] w-auto object-contain drop-shadow-[0_24px_34px_rgba(0,0,0,0.45)] transition duration-300"
                />
                <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/90 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setPhotoSide('front')}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                      photoSide === 'front'
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Frente
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoSide('back')}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                      photoSide === 'back'
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Espalda
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-wider text-[var(--text-muted)] uppercase">
                {product.category} · {product.collection}
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-bold text-[var(--text-primary)]">
                {product.name}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{product.subtitle}</p>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-display text-3xl font-bold text-[var(--text-primary)]">
                  {formatARS(product.price)}
                </span>
                {product.compareAtPrice && (
                  <span className="text-sm text-[var(--text-muted)] line-through">
                    {formatARS(product.compareAtPrice)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-emerald-500">
                3 cuotas sin interés de {formatARS(Math.round(product.price / 3))} · 10% OFF
                transferencia
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-medium uppercase tracking-wider">Color</span>
                  <span className="font-medium text-[var(--text-primary)]">{activeColor.name}</span>
                </div>
                <div className="mt-2.5 flex gap-2.5">
                  {product.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setColorIdx(idx)}
                      title={c.name}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        idx === colorIdx
                          ? 'scale-110 border-[#1BB3F5]'
                          : 'border-[var(--border-strong)] hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-medium uppercase tracking-wider">Talle</span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((v) => !v)}
                    className="flex items-center gap-1 text-[var(--text-secondary)] transition hover:text-[#1BB3F5]"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Guía de talles
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {SIZES.map((size) => {
                    const qty = product.stock[size] ?? 0;
                    const out = qty <= 0;
                    const selected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={out}
                        onClick={() => setSelectedSize(size)}
                        className={`rounded-xl border py-2.5 text-center transition ${
                          out
                            ? 'cursor-not-allowed border-[var(--border-subtle)] text-[var(--text-muted)] opacity-40 line-through'
                            : selected
                            ? 'border-[#1BB3F5] bg-[#1BB3F5]/15 text-[var(--text-primary)] font-semibold'
                            : 'border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[#1BB3F5]/60'
                        }`}
                      >
                        <div className="text-sm font-semibold">{size}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {out ? 'Sin stock' : `${qty} disp.`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {showSizeGuide && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs">
                    <table className="w-full text-left">
                      <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <tr>
                          <th className="px-3 py-2 font-medium">Talle</th>
                          <th className="px-3 py-2 font-medium">Pecho</th>
                          <th className="px-3 py-2 font-medium">Cintura</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                        {SIZE_GUIDE.map((r) => (
                          <tr key={r.size}>
                            <td className="px-3 py-1.5 font-semibold">{r.size}</td>
                            <td className="px-3 py-1.5">{r.chest}</td>
                            <td className="px-3 py-1.5">{r.waist}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              <button
                type="button"
                disabled={currentSizeStock <= 0}
                onClick={handleAdd}
                className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-bold tracking-[0.14em] uppercase transition ${
                  currentSizeStock <= 0
                    ? 'cursor-not-allowed bg-zinc-700 text-zinc-400'
                    : addedFeedback
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#1BB3F5] text-[#050608] hover:bg-[#49c5ff]'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    Agregado al carrito
                  </>
                ) : (
                  `Agregar al carrito · Talle ${selectedSize}`
                )}
              </button>

              <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#1BB3F5]" />
                  Envío en el día Córdoba
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1BB3F5]" />
                  Cambio gratis 30 días
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
