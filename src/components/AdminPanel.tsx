import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Package,
  ShoppingCart,
  AlertTriangle,
  Plus,
  Minus,
  Truck,
  Download,
  RotateCcw,
  Search,
  CheckCircle2,
  MapPin,
  X,
  BarChart3,
  Layers,
  Settings2,
} from 'lucide-react';
import {
  GarmentModelType,
  GenderCategory,
  Order,
  OrderStatus,
  Product,
  ProductSize,
  ShippingConfig,
  ShippingZoneId,
} from '../types/store';
import { formatARS } from '../data/initialData';

interface AdminPanelProps {
  products: Product[];
  orders: Order[];
  shippingConfig: ShippingConfig;
  onUpdateStock: (productId: string, size: ProductSize, delta: number) => void;
  onUpdatePrice: (productId: string, newPrice: number) => void;
  onAddProduct: (product: Product) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, trackingCode?: string) => void;
  onUpdateShippingConfig: (config: ShippingConfig) => void;
  onResetDemo: () => void;
  onGoToStore: () => void;
}

const SIZES: ProductSize[] = ['S', 'M', 'L', 'XL'];
const STATUS_FLOW: OrderStatus[] = ['Pendiente', 'Preparando', 'Despachado', 'Entregado'];

const STATUS_BADGE: Record<OrderStatus, string> = {
  Pendiente: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  Preparando: 'border-[#1BB3F5]/40 bg-[#1BB3F5]/15 text-[#68d5ff]',
  Despachado: 'border-violet-400/40 bg-violet-500/15 text-violet-300',
  Entregado: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  products,
  orders,
  shippingConfig,
  onUpdateStock,
  onUpdatePrice,
  onAddProduct,
  onUpdateOrderStatus,
  onUpdateShippingConfig,
  onResetDemo,
  onGoToStore,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'stock' | 'orders' | 'shipping'>(
    'overview'
  );
  const [stockSearch, setStockSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'Todos'>('Todos');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [showNewProductModal, setShowNewProductModal] = useState(false);

  // New Product Form State
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newPrice, setNewPrice] = useState('42900');
  const [newCategory, setNewCategory] = useState<GenderCategory>('Hombre');
  const [newModel, setNewModel] = useState<GarmentModelType>('sport');
  const [newColorName, setNewColorName] = useState('Bordó Fénix');
  const [newColorHex, setNewColorHex] = useState('#681523');
  const [newStockS, setNewStockS] = useState('6');
  const [newStockM, setNewStockM] = useState('10');
  const [newStockL, setNewStockL] = useState('8');
  const [newStockXL, setNewStockXL] = useState('4');

  // KPIs
  const totalRevenue = useMemo(
    () => orders.reduce((acc, o) => acc + o.total, 0),
    [orders]
  );
  const avgTicket = orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;
  const totalUnitsInStock = useMemo(
    () =>
      products.reduce(
        (acc, p) => acc + SIZES.reduce((sAcc, sz) => sAcc + (p.stock[sz] || 0), 0),
        0
      ),
    [products]
  );

  const lowStockAlerts = useMemo(() => {
    const alerts: Array<{ product: Product; size: ProductSize; qty: number }> = [];
    products.forEach((p) => {
      SIZES.forEach((sz) => {
        if (p.stock[sz] <= 3) {
          alerts.push({ product: p, size: sz, qty: p.stock[sz] });
        }
      });
    });
    return alerts;
  }, [products]);

  // Shipping breakdown stats
  const zoneBreakdown = useMemo(() => {
    let cbaCap = 0;
    let cbaInt = 0;
    let nacional = 0;
    orders.forEach((o) => {
      if (o.shippingZone === 'cordoba_capital' || o.shippingZone === 'cordoba_retiro') {
        cbaCap++;
      } else if (o.shippingZone === 'cordoba_interior') {
        cbaInt++;
      } else {
        nacional++;
      }
    });
    const total = Math.max(1, orders.length);
    return {
      cbaCap,
      cbaInt,
      nacional,
      cbaCapPct: Math.round((cbaCap / total) * 100),
      cbaIntPct: Math.round((cbaInt / total) * 100),
      nacionalPct: Math.round((nacional / total) * 100),
    };
  }, [orders]);

  // Mini bar chart data (last 6 days + live orders)
  const dailyRevenueBars = useMemo(() => {
    const buckets: Record<string, number> = {
      '24 Dic': 68500,
      '25 Dic': 118300,
      '26 Dic': 94200,
      '27 Dic': 142600,
      '28 Dic': 198470,
      'Hoy': 0,
    };
    orders.forEach((o) => {
      if (o.createdAt.startsWith('2026-12-29')) {
        buckets['Hoy'] += o.total;
      }
    });
    if (buckets['Hoy'] === 0) buckets['Hoy'] = 87900;
    const entries = Object.entries(buckets);
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);
    return entries.map(([day, value]) => ({
      day,
      value,
      heightPct: Math.max(12, Math.round((value / maxVal) * 100)),
    }));
  }, [orders]);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(stockSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(stockSearch.toLowerCase())
  );

  const filteredOrders =
    orderStatusFilter === 'Todos'
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  const handleExportCSV = () => {
    const header = 'ID,Fecha,Cliente,Provincia,Ciudad,Envio,Pago,Estado,Total\n';
    const rows = orders
      .map(
        (o) =>
          `"${o.id}","${new Date(o.createdAt).toLocaleDateString('es-AR')}","${o.customerName}","${o.province}","${o.city}","${o.shippingLabel}","${o.paymentMethod}","${o.status}",${o.total}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dtx-ventas-pedidos.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const imageByModel: Record<GarmentModelType, { front: string; back: string }> = {
      sport: { front: '/images/sport-front.png', back: '/images/sport-back.png' },
      comprex: { front: '/images/comprex-front.png', back: '/images/comprex-back.png' },
      'top-fenix': { front: '/images/fenix-front.png', back: '/images/fenix-back.png' },
      'short-aero': { front: '/images/short-aero-front.png', back: '/images/short-aero-back.png' },
      'calza-fenix': { front: '/images/calza-fenix-front.png', back: '/images/calza-fenix-back.png' },
      'buzo-apex': { front: '/images/buzo-apex-front.png', back: '/images/buzo-apex-back.png' },
      'musculosa-titan': {
        front: '/images/musculosa-titan-front.png',
        back: '/images/musculosa-titan-back.png',
      },
    };

    const product: Product = {
      id: `dtx-${Date.now()}`,
      sku: `DTX-${newModel.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
      name: newName.trim(),
      subtitle: newSubtitle.trim() || 'Nueva Colección DTX Performance',
      description:
        'Prenda oficial DTX desarrollada con tela técnica de alto rendimiento, costuras reforzadas e insignia cromada.',
      price: Math.max(1000, Number(newPrice) || 42900),
      category: newCategory,
      collection: 'Nuevo Drop',
      badge: 'NUEVO · 3D',
      model3d: newModel,
      image: imageByModel[newModel].front,
      backImage: imageByModel[newModel].back,
      imageFilter:
        newColorHex === '#12161F'
          ? 'grayscale(1) brightness(0.42) contrast(1.3)'
          : newColorHex === '#283447'
          ? 'hue-rotate(195deg) saturate(0.55) brightness(0.75) contrast(1.15)'
          : 'none',
      colors: [{ name: newColorName, hex: newColorHex, accentHex: '#1BB3F5' }],
      defaultColorIndex: 0,
      stock: {
        S: Math.max(0, Number(newStockS) || 0),
        M: Math.max(0, Number(newStockM) || 0),
        L: Math.max(0, Number(newStockL) || 0),
        XL: Math.max(0, Number(newStockXL) || 0),
      },
      specs: [
        'Tejido técnico Dry-Fit respirable',
        'Visualización 3D 360° habilitada',
        'Control de stock automático por talle',
      ],
    };

    onAddProduct(product);
    setShowNewProductModal(false);
    setNewName('');
    setNewSubtitle('');
  };

  return (
    <div className="min-h-screen bg-[#04060A] pb-20 pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Command Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Administración DTX
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Stock, ventas y envíos sincronizados en tiempo real con la tienda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#1BB3F5] hover:text-white"
            >
              <Download className="h-4 w-4 text-[#1BB3F5]" />
              Exportar Ventas CSV
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
            <button
              type="button"
              onClick={() => setShowNewProductModal(true)}
              className="flex items-center gap-1.5 rounded-lg bg-[#1BB3F5] px-4 py-2 text-xs font-bold tracking-wide text-[#04060A] uppercase shadow-[0_0_20px_rgba(27,179,245,0.35)] hover:bg-[#49c5ff]"
            >
              <Plus className="h-4 w-4" />
              Nueva Prenda
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Resumen & Métricas', BarChart3],
              ['stock', `Control de Stock (${products.length})`, Layers],
              ['orders', `Ventas y Pedidos (${orders.length})`, ShoppingCart],
              ['shipping', 'Tarifas de Envío', Settings2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === id
                  ? 'border-[#1BB3F5] bg-[#1BB3F5]/15 text-white shadow-[0_0_18px_rgba(27,179,245,0.2)]'
                  : 'border-white/10 bg-[#090E18] text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${activeTab === id ? 'text-[#1BB3F5]' : ''}`} />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="mt-6 space-y-6">
            {/* KPI Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#080D17] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] text-slate-400 uppercase">
                    Facturación Total
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1BB3F5]/15 text-[#1BB3F5]">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-white">
                  {formatARS(totalRevenue)}
                </div>
                <div className="mt-1 text-xs text-emerald-400">
                  +24% vs semana anterior · {orders.length} ventas
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#080D17] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] text-slate-400 uppercase">
                    Ticket Promedio
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                    <ShoppingCart className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-white">
                  {formatARS(avgTicket)}
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Promedio 1.8 prendas por carrito
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#080D17] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] text-slate-400 uppercase">
                    Stock Disponible
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                    <Package className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-white">
                  {totalUnitsInStock} <span className="text-base font-normal text-slate-400">unid.</span>
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  En {products.length} modelos activos
                </div>
              </div>

              <div className="rounded-2xl border border-amber-400/25 bg-[#080D17] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] text-amber-300 uppercase">
                    Alertas Stock Bajo
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-white">
                  {lowStockAlerts.length}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('stock')}
                  className="mt-1 text-xs font-medium text-[#68d5ff] hover:underline"
                >
                  Reponer en 1 clic →
                </button>
              </div>
            </div>

            {/* Chart + Shipping Zones + Alerts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Sales Bar Chart */}
              <div className="rounded-2xl border border-white/10 bg-[#080D17] p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      Evolución de Ventas (Últimos 6 días)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Se actualiza en tiempo real con cada compra realizada en la tienda.
                    </p>
                  </div>
                  <span className="rounded bg-[#1BB3F5]/15 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[#68d5ff]">
                    LIVE ARS
                  </span>
                </div>

                <div className="mt-8 flex h-52 items-end justify-between gap-3">
                  {dailyRevenueBars.map((bar) => (
                    <div key={bar.day} className="flex flex-1 flex-col items-center gap-2">
                      <span className="font-mono-tech text-[10px] text-slate-400">
                        ${Math.round(bar.value / 1000)}k
                      </span>
                      <div className="flex h-36 w-full items-end rounded-t-lg bg-white/[0.03] p-1">
                        <div
                          className={`w-full rounded-t-md transition-all duration-700 ${
                            bar.day === 'Hoy'
                              ? 'bg-gradient-to-t from-[#1BB3F5] to-[#7be0ff] shadow-[0_0_20px_rgba(27,179,245,0.45)]'
                              : 'bg-gradient-to-t from-[#681523] to-[#b0263d]'
                          }`}
                          style={{ height: `${bar.heightPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          bar.day === 'Hoy' ? 'text-[#68d5ff] font-bold' : 'text-slate-400'
                        }`}
                      >
                        {bar.day}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shipping Distribution & Low Stock */}
              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-2xl border border-white/10 bg-[#080D17] p-6">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#1BB3F5]" />
                    <h3 className="font-display text-base font-bold text-white">
                      Distribución de Envíos
                    </h3>
                  </div>
                  <div className="mt-4 space-y-3.5 text-xs">
                    {[
                      {
                        label: 'Córdoba Capital (Moto / Retiro)',
                        count: zoneBreakdown.cbaCap,
                        pct: zoneBreakdown.cbaCapPct,
                        color: 'bg-[#1BB3F5]',
                      },
                      {
                        label: 'Interior de Córdoba',
                        count: zoneBreakdown.cbaInt,
                        pct: zoneBreakdown.cbaIntPct,
                        color: 'bg-emerald-400',
                      },
                      {
                        label: 'Otras Provincias (Andreani / Correo)',
                        count: zoneBreakdown.nacional,
                        pct: zoneBreakdown.nacionalPct,
                        color: 'bg-rose-500',
                      },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="flex justify-between text-slate-300">
                          <span>{row.label}</span>
                          <span className="font-mono-tech font-bold text-white">
                            {row.count} ({row.pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Low Stock Alerts */}
                <div className="rounded-2xl border border-amber-400/20 bg-[#080D17] p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-white">
                      Talles a Reponer (≤ 3 u.)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('stock')}
                      className="text-xs text-[#68d5ff] hover:underline"
                    >
                      Ver todos
                    </button>
                  </div>
                  {lowStockAlerts.length === 0 ? (
                    <p className="mt-3 text-xs text-emerald-400">
                      ¡Excelente! Todo el catálogo tiene stock saludable.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {lowStockAlerts.slice(0, 4).map((a) => (
                        <div
                          key={`${a.product.id}-${a.size}`}
                          className="flex items-center justify-between rounded-lg border border-white/5 bg-[#050810] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-white">{a.product.name}</span>
                            <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 font-mono-tech text-[10px] text-slate-300">
                              Talle {a.size}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono-tech font-bold ${
                                a.qty === 0 ? 'text-rose-400' : 'text-amber-400'
                              }`}
                            >
                              {a.qty === 0 ? 'AGOTADO' : `${a.qty} u.`}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateStock(a.product.id, a.size, 5)}
                              className="rounded bg-[#1BB3F5]/20 px-2 py-1 font-mono-tech text-[10px] font-bold text-[#68d5ff] hover:bg-[#1BB3F5] hover:text-[#04060A]"
                            >
                              +5 u.
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY / STOCK MANAGEMENT */}
        {activeTab === 'stock' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  placeholder="Buscar por prenda, SKU o categoría..."
                  className="w-full rounded-xl border border-white/15 bg-[#080D17] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#1BB3F5] focus:outline-none"
                />
              </div>
              <p className="text-xs text-slate-400">
                Tip: Usá <strong className="text-white">+ / -</strong> para ajustar stock en 1 clic
                y volvé a la tienda para verlo reflejado al instante.
              </p>
            </div>

            <div className="space-y-3">
              {filteredProducts.map((product) => {
                const totalStock = SIZES.reduce((s, sz) => s + product.stock[sz], 0);
                return (
                  <div
                    key={product.id}
                    className="rounded-2xl border border-white/10 bg-[#080D17] p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                      {/* Product Info */}
                      <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#050810] p-1.5">
                          <img
                            src={product.image}
                            alt={product.name}
                            style={{ filter: product.imageFilter || 'none' }}
                            className="max-h-full w-auto object-contain"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-lg font-bold text-white">
                              {product.name}
                            </h3>
                            <span className="rounded bg-white/10 px-2 py-0.5 font-mono-tech text-[10px] text-slate-300">
                              {product.sku}
                            </span>
                            <span className="rounded bg-[#1BB3F5]/15 px-2 py-0.5 text-[10px] font-semibold text-[#68d5ff]">
                              {product.category}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                            <label className="flex items-center gap-1.5 text-slate-400">
                              Precio ARS:
                              <input
                                type="number"
                                step={500}
                                value={product.price}
                                onChange={(e) =>
                                  onUpdatePrice(product.id, Math.max(1000, Number(e.target.value)))
                                }
                                className="w-28 rounded-md border border-white/15 bg-[#050810] px-2 py-1 font-mono-tech font-bold text-white focus:border-[#1BB3F5] focus:outline-none"
                              />
                            </label>
                            <span className="text-slate-400">
                              Stock total:{' '}
                              <strong
                                className={
                                  totalStock <= 8 ? 'text-amber-400' : 'text-emerald-400'
                                }
                              >
                                {totalStock} u.
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Stock Controls by Size */}
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {SIZES.map((sz) => {
                          const qty = product.stock[sz];
                          const statusColor =
                            qty === 0
                              ? 'border-rose-500/40 bg-rose-500/10'
                              : qty <= 3
                              ? 'border-amber-400/40 bg-amber-500/10'
                              : 'border-white/10 bg-[#050810]';
                          return (
                            <div
                              key={sz}
                              className={`flex flex-col items-center rounded-xl border px-3 py-2 ${statusColor}`}
                            >
                              <span className="font-mono-tech text-[10px] font-bold text-slate-400">
                                TALLE {sz}
                              </span>
                              <div className="mt-1.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onUpdateStock(product.id, sz, -1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span
                                  className={`w-6 text-center font-mono-tech text-sm font-bold ${
                                    qty === 0
                                      ? 'text-rose-400'
                                      : qty <= 3
                                      ? 'text-amber-300'
                                      : 'text-white'
                                  }`}
                                >
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateStock(product.id, sz, 1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1BB3F5]/25 text-[#68d5ff] hover:bg-[#1BB3F5] hover:text-[#04060A]"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SALES & ORDERS */}
        {activeTab === 'orders' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['Todos', ...STATUS_FLOW] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    orderStatusFilter === st
                      ? 'border-[#1BB3F5] bg-[#1BB3F5] text-[#04060A]'
                      : 'border-white/10 bg-[#080D17] text-slate-300 hover:border-white/25'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const nextStatusIdx = STATUS_FLOW.indexOf(order.status) + 1;
                const nextStatus =
                  nextStatusIdx < STATUS_FLOW.length ? STATUS_FLOW[nextStatusIdx] : null;
                const trackingVal = trackingDrafts[order.id] ?? order.trackingCode ?? '';

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-white/10 bg-[#080D17] p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono-tech text-sm font-bold text-[#68d5ff]">
                            #{order.id}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              STATUS_BADGE[order.status]
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(order.createdAt).toLocaleString('es-AR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-semibold text-white">
                          {order.customerName}{' '}
                          <span className="font-normal text-slate-400">
                            · {order.customerPhone} · {order.customerEmail}
                          </span>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <div className="font-display text-2xl font-bold text-white">
                          {formatARS(order.total)}
                        </div>
                        <div className="text-xs text-slate-400">{order.paymentMethod}</div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                      {/* Items */}
                      <div className="space-y-1.5 lg:col-span-5">
                        <div className="font-mono-tech text-[10px] text-slate-500 uppercase">
                          Prendas compradas
                        </div>
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between rounded-lg bg-[#050810] px-3 py-1.5 text-xs"
                          >
                            <span className="text-slate-200">
                              <strong className="text-[#68d5ff]">{item.quantity}x</strong>{' '}
                              {item.productName} ({item.colorName} · {item.size})
                            </span>
                            <span className="font-mono-tech text-slate-400">
                              {formatARS(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Destination & Shipping */}
                      <div className="lg:col-span-4">
                        <div className="font-mono-tech text-[10px] text-slate-500 uppercase">
                          Logística y Destino
                        </div>
                        <div className="mt-1.5 flex items-start gap-2 text-xs text-slate-300">
                          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#1BB3F5]" />
                          <div>
                            <div className="font-semibold text-white">{order.shippingLabel}</div>
                            <div>
                              {order.city}, {order.province} (CP {order.postalCode})
                            </div>
                            <div className="text-slate-400">{order.address}</div>
                          </div>
                        </div>
                      </div>

                      {/* 1-Click Workflow Controls */}
                      <div className="flex flex-col justify-between gap-2 lg:col-span-3">
                        <div>
                          <label className="font-mono-tech text-[10px] text-slate-500 uppercase">
                            Código Seguimiento
                          </label>
                          <input
                            type="text"
                            value={trackingVal}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Ej: AND-3600..."
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] px-2.5 py-1.5 font-mono-tech text-xs text-white placeholder-slate-600 focus:border-[#1BB3F5] focus:outline-none"
                          />
                        </div>

                        {nextStatus ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOrderStatus(order.id, nextStatus, trackingVal || undefined)
                            }
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1BB3F5] py-2 text-xs font-bold text-[#04060A] hover:bg-[#49c5ff]"
                          >
                            Marcar como "{nextStatus}" →
                          </button>
                        ) : (
                          <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            Pedido completado
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: SHIPPING RATES CONFIG */}
        {activeTab === 'shipping' && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#080D17] p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Configuración de Envíos (Córdoba &amp; Nacional)
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Modificá cualquier tarifa o el monto mínimo de envío gratis. Se actualiza en el
                  cotizador y checkout automáticamente.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToStore}
                className="rounded-lg border border-[#1BB3F5]/40 bg-[#1BB3F5]/10 px-4 py-2 text-xs font-semibold text-[#68d5ff] hover:bg-[#1BB3F5] hover:text-[#04060A]"
              >
                Probar en Tienda →
              </button>
            </div>

            <div className="mt-6 max-w-md rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <label className="block font-mono-tech text-[11px] font-bold text-emerald-300 uppercase">
                Monto mínimo para ENVÍO GRATIS (ARS)
              </label>
              <input
                type="number"
                step={5000}
                value={shippingConfig.freeShippingThreshold}
                onChange={(e) =>
                  onUpdateShippingConfig({
                    ...shippingConfig,
                    freeShippingThreshold: Math.max(0, Number(e.target.value)),
                  })
                }
                className="mt-2 w-full rounded-lg border border-white/15 bg-[#050810] px-3 py-2 font-mono-tech text-lg font-bold text-white focus:border-[#1BB3F5] focus:outline-none"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {(Object.keys(shippingConfig.rates) as ShippingZoneId[]).map((zoneId) => {
                const r = shippingConfig.rates[zoneId];
                return (
                  <div
                    key={zoneId}
                    className="rounded-xl border border-white/10 bg-[#050810] p-4"
                  >
                    <div className="font-semibold text-white">{r.label}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{r.subtitle}</div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400">Costo (ARS)</label>
                        <input
                          type="number"
                          step={500}
                          value={r.price}
                          onChange={(e) =>
                            onUpdateShippingConfig({
                              ...shippingConfig,
                              rates: {
                                ...shippingConfig.rates,
                                [zoneId]: { ...r, price: Math.max(0, Number(e.target.value)) },
                              },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#080D17] px-3 py-2 font-mono-tech text-sm font-bold text-[#68d5ff] focus:border-[#1BB3F5] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">Demora estimada</label>
                        <input
                          type="text"
                          value={r.eta}
                          onChange={(e) =>
                            onUpdateShippingConfig({
                              ...shippingConfig,
                              rates: {
                                ...shippingConfig.rates,
                                [zoneId]: { ...r, eta: e.target.value },
                              },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#080D17] px-3 py-2 text-sm text-white focus:border-[#1BB3F5] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* NEW PRODUCT MODAL */}
      {showNewProductModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowNewProductModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#1BB3F5]/40 bg-[#080D17] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-xl font-bold text-white">
                Cargar Nueva Prenda al Catálogo
              </h3>
              <button
                type="button"
                onClick={() => setShowNewProductModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs text-slate-400">Nombre de la prenda *</label>
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej: Remera Comprex Pro v2"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] px-3 py-2 text-sm text-white focus:border-[#1BB3F5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400">Subtítulo técnico</label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="Ej: Compresión Dry-Fit · Edición Limitada"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] px-3 py-2 text-sm text-white focus:border-[#1BB3F5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400">Precio ARS</label>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] px-3 py-2 text-sm text-white focus:border-[#1BB3F5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400">Categoría</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as GenderCategory)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] px-2.5 py-2 text-sm text-white"
                  >
                    <option value="Hombre">Hombre</option>
                    <option value="Mujer">Mujer</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400">Molde 3D</label>
                  <select
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value as GarmentModelType)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] px-2.5 py-2 text-sm text-white"
                  >
                    <option value="sport">Remera Sport 3D</option>
                    <option value="comprex">Comprex 3D</option>
                    <option value="top-fenix">Top Fénix 3D</option>
                    <option value="short-aero">Short Aero 3D</option>
                    <option value="calza-fenix">Calza Fénix 3D</option>
                    <option value="buzo-apex">Buzo Hoodie Apex 3D</option>
                    <option value="musculosa-titan">Musculosa Titan 3D</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400">Color principal</label>
                <div className="mt-1.5 flex gap-2">
                  {[
                    { name: 'Bordó Fénix', hex: '#681523' },
                    { name: 'Negro Obsidian', hex: '#12161F' },
                    { name: 'Grafito Cyber', hex: '#283447' },
                  ].map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setNewColorName(c.name);
                        setNewColorHex(c.hex);
                      }}
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${
                        newColorHex === c.hex
                          ? 'border-[#1BB3F5] bg-[#1BB3F5]/15 text-white'
                          : 'border-white/10 bg-[#050810] text-slate-400'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/30"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400">Stock inicial por talle</label>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {[
                    ['S', newStockS, setNewStockS],
                    ['M', newStockM, setNewStockM],
                    ['L', newStockL, setNewStockL],
                    ['XL', newStockXL, setNewStockXL],
                  ].map(([sz, val, setter]) => (
                    <div key={sz as string}>
                      <span className="block text-center font-mono-tech text-[10px] text-slate-400">
                        {sz as string}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={val as string}
                        onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#050810] py-1.5 text-center font-mono-tech text-sm text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#1BB3F5] py-3 font-display text-sm font-bold tracking-wider text-[#04060A] uppercase hover:bg-[#49c5ff]"
              >
                Publicar Prenda en Tienda Online
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
