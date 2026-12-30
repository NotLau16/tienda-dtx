import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  CartItem,
  Order,
  OrderStatus,
  Product,
  ProductSize,
  ShippingConfig,
} from './types/store';
import {
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SHIPPING_CONFIG,
} from './data/initialData';
import { Navbar } from './components/Navbar';
import { Storefront } from './components/Storefront';
import { Product3DModal } from './components/Product3DModal';
import { CinematicIntro } from './components/CinematicIntro';
import { CartFlyOverlay, FlyingCartItem } from './components/CartFlyOverlay';

const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const CartCheckoutDrawer = lazy(() =>
  import('./components/CartCheckoutDrawer').then((m) => ({ default: m.CartCheckoutDrawer }))
);

const STORAGE_KEYS = {
  products: 'dtx_proto_products_v3',
  orders: 'dtx_proto_orders_v3',
  shipping: 'dtx_proto_shipping_v3',
  theme: 'dtx_proto_theme_v1',
};

function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [viewMode, setViewMode] = useState<'store' | 'admin'>('store');
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    loadState(STORAGE_KEYS.theme, 'dark')
  );
  const [products, setProducts] = useState<Product[]>(() =>
    loadState(STORAGE_KEYS.products, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadState(STORAGE_KEYS.orders, INITIAL_ORDERS)
  );
  const [shippingConfig, setShippingConfig] = useState<ShippingConfig>(() =>
    loadState(STORAGE_KEYS.shipping, INITIAL_SHIPPING_CONFIG)
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartBounceKey, setCartBounceKey] = useState(0);
  const [flyingItems, setFlyingItems] = useState<FlyingCartItem[]>([]);
  const [inspectedProductId, setInspectedProductId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; image?: string } | null>(null);
  const [introKey, setIntroKey] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const [introRevealed, setIntroRevealed] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.shipping, JSON.stringify(shippingConfig));
    } catch {
      // ignore
    }
  }, [shippingConfig]);

  const showToast = (msg: string, image?: string) => {
    setToast({ msg, image });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 2800);
  };

  const inspectedProduct = useMemo(
    () => products.find((p) => p.id === inspectedProductId) || null,
    [products, inspectedProductId]
  );

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const handleAddToCart = (
    product: Product,
    size: ProductSize,
    colorIndex: number,
    origin?: { x: number; y: number }
  ) => {
    const available = product.stock[size] ?? 0;
    if (available <= 0) {
      showToast(`Sin stock disponible en talle ${size}`);
      return;
    }
    const color = product.colors[colorIndex] || product.colors[0];
    const garmentImg = color.frontImage || product.image;

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size && i.colorName === color.name
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(available, next[existingIdx].quantity + 1);
        next[existingIdx] = { ...next[existingIdx], quantity: nextQty };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          size,
          colorName: color.name,
          colorHex: color.hex,
          quantity: 1,
        },
      ];
    });

    // Launch parabolic fly-to-cart animation into the Navbar Cart Icon!
    const cartBtn = document.getElementById('dtx-cart-button');
    if (cartBtn) {
      const targetRect = cartBtn.getBoundingClientRect();
      const startX = origin?.x ?? window.innerWidth * 0.5;
      const startY = origin?.y ?? window.innerHeight * 0.6;
      const flyId = Date.now() + Math.random();
      setFlyingItems((prev) => [
        ...prev,
        {
          id: flyId,
          image: garmentImg,
          startX,
          startY,
          endX: targetRect.left + targetRect.width / 2,
          endY: targetRect.top + targetRect.height / 2,
        },
      ]);
      // Impact bounce & shockwave right when the flying garment lands on the cart icon
      window.setTimeout(() => {
        setCartBounceKey((k) => k + 1);
      }, 590);
      window.setTimeout(() => {
        setFlyingItems((prev) => prev.filter((it) => it.id !== flyId));
      }, 740);
    } else {
      setCartBounceKey((k) => k + 1);
    }

    showToast(`Agregado: ${product.name} (${color.name} · Talle ${size})`, garmentImg);
  };

  const handleUpdateCartQty = (index: number, delta: number) => {
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const prod = products.find((p) => p.id === target.productId);
      const maxStock = prod ? prod.stock[target.size] : 99;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      const next = [...prev];
      next[index] = { ...target, quantity: Math.min(maxStock, nextQty) };
      return next;
    });
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCompleteOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'status'>): Order => {
    const nextNum = 1049 + orders.length;
    const newOrder: Order = {
      ...orderData,
      id: `DTX-2026-${nextNum}`,
      createdAt: new Date().toISOString(),
      status: 'Pendiente',
    };

    setProducts((prev) =>
      prev.map((prod) => {
        const matchingItems = newOrder.items.filter((i) => i.productId === prod.id);
        if (matchingItems.length === 0) return prod;
        const nextStock = { ...prod.stock };
        matchingItems.forEach((item) => {
          nextStock[item.size] = Math.max(0, (nextStock[item.size] ?? 0) - item.quantity);
        });
        return { ...prod, stock: nextStock };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    showToast(`¡Pedido ${newOrder.id} registrado! Stock actualizado.`);
    return newOrder;
  };

  const handleUpdateStock = (productId: string, size: ProductSize, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          stock: {
            ...p.stock,
            [size]: Math.max(0, (p.stock[size] ?? 0) + delta),
          },
        };
      })
    );
  };

  const handleUpdatePrice = (productId: string, newPrice: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, price: newPrice } : p))
    );
  };

  const handleAddProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
    showToast(`Nueva prenda "${product.name}" publicada en la tienda.`);
  };

  const handleUpdateOrderStatus = (
    orderId: string,
    status: OrderStatus,
    trackingCode?: string
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, trackingCode: trackingCode ?? o.trackingCode }
          : o
      )
    );
    showToast(`Pedido #${orderId} actualizado a "${status}"`);
  };

  const handleResetDemo = () => {
    setProducts(INITIAL_PRODUCTS);
    setOrders(INITIAL_ORDERS);
    setShippingConfig(INITIAL_SHIPPING_CONFIG);
    setCart([]);
    localStorage.removeItem(STORAGE_KEYS.products);
    localStorage.removeItem(STORAGE_KEYS.orders);
    localStorage.removeItem(STORAGE_KEYS.shipping);
    showToast('Datos de demostración restablecidos.');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-300">
      {showIntro && (
        <CinematicIntro
          key={introKey}
          onRevealStart={() => setIntroRevealed(true)}
          onFinish={() => setShowIntro(false)}
        />
      )}

      <Navbar
        viewMode={viewMode}
        onToggleView={(m) => {
          setViewMode(m);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cartCount}
        cartBounceKey={cartBounceKey}
        onOpenCart={() => setCartOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {viewMode === 'store' ? (
        <Storefront
          products={products}
          shippingConfig={shippingConfig}
          introRevealed={introRevealed}
          onReplayIntro={() => {
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            setIntroRevealed(false);
            setShowIntro(true);
            setIntroKey((k) => k + 1);
          }}
          onInspectProduct={(p) => setInspectedProductId(p.id)}
          onAddToCart={handleAddToCart}
          onGoToAdmin={() => {
            setViewMode('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1BB3F5] border-t-transparent" />
            </div>
          }
        >
          <AdminPanel
            products={products}
            orders={orders}
            shippingConfig={shippingConfig}
            onUpdateStock={handleUpdateStock}
            onUpdatePrice={handleUpdatePrice}
            onAddProduct={handleAddProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateShippingConfig={setShippingConfig}
            onResetDemo={handleResetDemo}
            onGoToStore={() => {
              setViewMode('store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </Suspense>
      )}

      <Product3DModal
        product={inspectedProduct}
        onClose={() => setInspectedProductId(null)}
        onAddToCart={handleAddToCart}
      />

      {cartOpen && (
        <Suspense fallback={null}>
          <CartCheckoutDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            cart={cart}
            products={products}
            shippingConfig={shippingConfig}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onCompleteOrder={handleCompleteOrder}
            onGoToAdmin={() => {
              setViewMode('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </Suspense>
      )}

      <CartFlyOverlay items={flyingItems} />

      {toast && (
        <div
          key={toast.msg}
          className="animate-toast-in fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-2xl border border-[#1BB3F5]/55 bg-[var(--bg-card)]/95 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          {toast.image ? (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg p-1"
              style={{ background: 'var(--garment-stage-bg)' }}
            >
              <img src={toast.image} alt="" className="max-h-full w-auto object-contain" />
            </div>
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#1BB3F5]" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}

export default App;
