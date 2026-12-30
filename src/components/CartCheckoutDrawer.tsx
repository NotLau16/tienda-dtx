import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  Truck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  LayoutDashboard,
  ShoppingBag,
} from 'lucide-react';
import {
  CartItem,
  Order,
  PaymentMethod,
  Product,
  ShippingConfig,
  ShippingZoneId,
} from '../types/store';
import { ARGENTINA_PROVINCES, CORDOBA_CITIES, formatARS } from '../data/initialData';
import { CustomSelect } from './CustomSelect';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  shippingConfig: ShippingConfig;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onCompleteOrder: (orderData: Omit<Order, 'id' | 'createdAt' | 'status'>) => Order;
  onGoToAdmin: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  onClose,
  cart,
  products,
  shippingConfig,
  onUpdateQty,
  onRemoveItem,
  onCompleteOrder,
  onGoToAdmin,
}) => {
  const [step, setStep] = useState<'cart' | 'shipping' | 'payment' | 'success'>('cart');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [province, setProvince] = useState('Córdoba');
  const [city, setCity] = useState('Córdoba Capital');
  const [postalCode, setPostalCode] = useState('5000');
  const [address, setAddress] = useState('');
  const [shippingZone, setShippingZone] = useState<ShippingZoneId>('cordoba_capital');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Mercado Pago');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (province === 'Córdoba') {
      if (city === 'Córdoba Capital') {
        if (shippingZone !== 'cordoba_capital' && shippingZone !== 'cordoba_retiro') {
          setShippingZone('cordoba_capital');
        }
      } else {
        if (shippingZone !== 'cordoba_interior' && shippingZone !== 'cordoba_retiro') {
          setShippingZone('cordoba_interior');
        }
      }
    } else {
      if (shippingZone !== 'nacional_andreani' && shippingZone !== 'nacional_correo') {
        setShippingZone('nacional_andreani');
      }
    }
  }, [province, city]);

  useEffect(() => {
    if (!open && step === 'success') {
      setStep('cart');
      setCompletedOrder(null);
    }
  }, [open]);

  if (!open) return null;

  const enrichedItems = cart
    .map((item, idx) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product, idx } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = enrichedItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  const freeShippingRemaining = Math.max(0, shippingConfig.freeShippingThreshold - subtotal);
  const qualifiesFreeShipping = subtotal >= shippingConfig.freeShippingThreshold;
  const freeProgress = Math.min(100, (subtotal / shippingConfig.freeShippingThreshold) * 100);

  const selectedRate = shippingConfig.rates[shippingZone];
  const shippingCost =
    shippingZone === 'cordoba_retiro' || qualifiesFreeShipping ? 0 : selectedRate.price;

  const discount =
    paymentMethod === 'Transferencia Bancaria (10% OFF)' ? Math.round(subtotal * 0.1) : 0;

  const finalTotal = subtotal - discount + shippingCost;

  const availableZones: ShippingZoneId[] =
    province === 'Córdoba'
      ? city === 'Córdoba Capital'
        ? ['cordoba_capital', 'cordoba_retiro']
        : ['cordoba_interior', 'cordoba_retiro']
      : ['nacional_andreani', 'nacional_correo'];

  const handleProceedToPayment = () => {
    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setFormError('Completá nombre, email y WhatsApp para continuar.');
      return;
    }
    if (shippingZone !== 'cordoba_retiro' && (!address.trim() || !postalCode.trim())) {
      setFormError('Ingresá tu dirección y código postal para el envío.');
      return;
    }
    setFormError('');
    setStep('payment');
  };

  const handleConfirmPurchase = () => {
    const order = onCompleteOrder({
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      province,
      city: city.trim() || province,
      postalCode: postalCode.trim() || '5000',
      address:
        shippingZone === 'cordoba_retiro'
          ? 'Retiro en Punto DTX (Bv. Chacabuco 640, Nueva Córdoba)'
          : address.trim(),
      shippingZone,
      shippingLabel: selectedRate.label,
      shippingCost,
      paymentMethod,
      discount,
      subtotal,
      total: finalTotal,
      items: enrichedItems.map((i) => ({
        productId: i.product.id,
        productName: i.product.name,
        size: i.size,
        colorName: i.colorName,
        quantity: i.quantity,
        unitPrice: i.product.price,
      })),
    });
    setCompletedOrder(order);
    setStep('success');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border-strong)] bg-[var(--bg-primary)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#1BB3F5]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {step === 'cart' && 'Tu Carrito'}
                {step === 'shipping' && 'Datos y Envío'}
                {step === 'payment' && 'Método de Pago'}
                {step === 'success' && 'Pedido Confirmado'}
              </h2>
              {step !== 'success' && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Paso {step === 'cart' ? '1' : step === 'shipping' ? '2' : '3'} de 3
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 'cart' && (
            <>
              <div className="mb-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <Truck className="h-4 w-4 shrink-0 text-[#1BB3F5]" />
                  {qualifiesFreeShipping ? (
                    <span className="font-semibold text-emerald-500">
                      Tenés envío gratis a todo el país
                    </span>
                  ) : (
                    <span>
                      Te faltan{' '}
                      <strong className="text-[var(--text-primary)]">
                        {formatARS(freeShippingRemaining)}
                      </strong>{' '}
                      para envío gratis
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      qualifiesFreeShipping ? 'bg-emerald-500' : 'bg-[#1BB3F5]'
                    }`}
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>

              {enrichedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <ShoppingBag className="h-10 w-10 text-[var(--text-muted)]" />
                  <p className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                    Tu carrito está vacío
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                    Explorá la colección y elegí tu talle para comenzar.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {enrichedItems.map((item) => {
                    const maxStock = item.product.stock[item.size] ?? 0;
                    const colorObj = item.product.colors.find((c) => c.name === item.colorName);
                    return (
                      <div
                        key={`${item.productId}-${item.size}-${item.colorName}`}
                        className="flex gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3"
                      >
                        <div className="flex h-20 w-18 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] p-1.5">
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            style={{
                              filter: colorObj?.cssFilter || item.product.imageFilter || 'none',
                            }}
                            className="max-h-full w-auto object-contain"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                {item.product.name}
                              </h4>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {item.colorName} · Talle {item.size}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.idx)}
                              className="text-[var(--text-muted)] hover:text-rose-500"
                              aria-label="Eliminar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.idx, -1)}
                                className="rounded p-1 text-[var(--text-secondary)]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-[var(--text-primary)]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={item.quantity >= maxStock}
                                onClick={() => onUpdateQty(item.idx, 1)}
                                className="rounded p-1 text-[var(--text-secondary)] disabled:opacity-30"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                              {formatARS(item.product.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {step === 'shipping' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  1. Tus datos
                </h3>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre y Apellido *"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email *"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="WhatsApp *"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  2. Destino
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <CustomSelect
                    value={province}
                    options={ARGENTINA_PROVINCES}
                    onChange={(val) => {
                      setProvince(val);
                      if (val === 'Córdoba') {
                        setCity('Córdoba Capital');
                        setPostalCode('5000');
                      } else {
                        setCity('');
                      }
                    }}
                    ariaLabel="Provincia"
                  />

                  {province === 'Córdoba' ? (
                    <CustomSelect
                      value={city}
                      options={CORDOBA_CITIES}
                      onChange={setCity}
                      ariaLabel="Ciudad"
                    />
                  ) : (
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Ciudad / Localidad"
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                    />
                  )}
                </div>

                <div className="space-y-2 pt-1">
                  {availableZones.map((zoneId) => {
                    const rate = shippingConfig.rates[zoneId];
                    const isFree = zoneId === 'cordoba_retiro' || qualifiesFreeShipping;
                    const active = shippingZone === zoneId;
                    return (
                      <button
                        key={zoneId}
                        type="button"
                        onClick={() => setShippingZone(zoneId)}
                        className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#1BB3F5] bg-[#1BB3F5]/10'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">
                            {rate.label}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">{rate.eta}</div>
                        </div>
                        <span
                          className={`ml-3 shrink-0 font-display text-sm font-bold ${
                            isFree ? 'text-emerald-500' : 'text-[#1BB3F5]'
                          }`}
                        >
                          {isFree ? 'Gratis' : formatARS(rate.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {shippingZone !== 'cordoba_retiro' && (
                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Calle, altura, depto *"
                      className="col-span-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="CP *"
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
                  {formError}
                </div>
              )}
            </div>
          )}

          {step === 'payment' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Elegí cómo pagar
                </h3>
                {(
                  [
                    {
                      id: 'Mercado Pago',
                      desc: 'Dinero en cuenta, débito o crédito',
                    },
                    {
                      id: 'Transferencia Bancaria (10% OFF)',
                      desc: '10% de descuento automático en tu total',
                    },
                    {
                      id: 'Tarjeta Crédito (3 cuotas s/i)',
                      desc: `3 cuotas sin interés de ${formatARS(Math.round(finalTotal / 3))}`,
                    },
                  ] as Array<{ id: PaymentMethod; desc: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      paymentMethod === m.id
                        ? 'border-[#1BB3F5] bg-[#1BB3F5]/10'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-primary)]'
                    }`}
                  >
                    <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#1BB3F5]" />
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{m.id}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{m.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 'success' && completedOrder && (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500" />
              <p className="mt-3 text-xs font-semibold text-[#1BB3F5] uppercase">
                Orden {completedOrder.id}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
                ¡Gracias por tu compra!
              </h3>
              <p className="mt-2 max-w-sm text-xs text-[var(--text-secondary)]">
                El stock se descontó automáticamente y tu pedido ya figura en el Panel Admin.
              </p>

              <div className="mt-6 flex w-full flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToAdmin();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1BB3F5] py-3 text-xs font-bold tracking-wider text-[#050608] uppercase"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Ver venta en Panel Admin
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-full border border-[var(--border-strong)] py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Seguir en la tienda
                </button>
              </div>
            </div>
          )}
        </div>

        {step !== 'success' && enrichedItems.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[var(--text-muted)]">
                <span>Subtotal</span>
                <span className="text-[var(--text-primary)]">{formatARS(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span>Descuento Transferencia (10%)</span>
                  <span>-{formatARS(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--text-muted)]">
                <span>Envío</span>
                <span className={shippingCost === 0 ? 'font-semibold text-emerald-500' : ''}>
                  {shippingCost === 0 ? 'Gratis' : formatARS(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 font-display text-lg font-bold text-[var(--text-primary)]">
                <span>Total</span>
                <span className="text-[#1BB3F5]">{formatARS(finalTotal)}</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              {step !== 'cart' && (
                <button
                  type="button"
                  onClick={() => setStep(step === 'payment' ? 'shipping' : 'cart')}
                  className="flex items-center justify-center rounded-full border border-[var(--border-strong)] px-4 text-[var(--text-secondary)]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}

              {step === 'cart' && (
                <button
                  type="button"
                  onClick={() => setStep('shipping')}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1BB3F5] py-3.5 text-xs font-bold tracking-wider text-[#050608] uppercase hover:bg-[#49c5ff]"
                >
                  Iniciar compra
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {step === 'shipping' && (
                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1BB3F5] py-3.5 text-xs font-bold tracking-wider text-[#050608] uppercase hover:bg-[#49c5ff]"
                >
                  Continuar al pago
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {step === 'payment' && (
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-500 py-3.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-emerald-400"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Confirmar · {formatARS(finalTotal)}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
