export type GarmentModelType =
  | 'sport'
  | 'comprex'
  | 'top-fenix'
  | 'short-aero'
  | 'calza-fenix'
  | 'buzo-apex'
  | 'musculosa-titan';

export type GenderCategory = 'Hombre' | 'Mujer' | 'Unisex';

export type ProductSize = 'S' | 'M' | 'L' | 'XL';

export interface ProductColorway {
  name: string;
  hex: string;
  accentHex?: string;
  frontImage?: string;
  backImage?: string;
  cssFilter?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  category: GenderCategory;
  collection: string;
  badge?: string;
  model3d: GarmentModelType;
  image: string;
  backImage: string;
  imageFilter?: string;
  colors: ProductColorway[];
  defaultColorIndex: number;
  stock: Record<ProductSize, number>;
  specs: string[];
  featured?: boolean;
}

export interface CartItem {
  productId: string;
  size: ProductSize;
  colorName: string;
  colorHex: string;
  quantity: number;
}

export type ShippingZoneId =
  | 'cordoba_retiro'
  | 'cordoba_capital'
  | 'cordoba_interior'
  | 'nacional_correo'
  | 'nacional_andreani';

export interface ShippingConfig {
  freeShippingThreshold: number;
  rates: Record<
    ShippingZoneId,
    {
      label: string;
      subtitle: string;
      eta: string;
      price: number;
    }
  >;
}

export type OrderStatus = 'Pendiente' | 'Preparando' | 'Despachado' | 'Entregado';

export type PaymentMethod =
  | 'Mercado Pago'
  | 'Transferencia Bancaria (10% OFF)'
  | 'Tarjeta Crédito (3 cuotas s/i)';

export interface OrderItemSnapshot {
  productId: string;
  productName: string;
  size: ProductSize;
  colorName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  province: string;
  city: string;
  postalCode: string;
  address: string;
  shippingZone: ShippingZoneId;
  shippingLabel: string;
  shippingCost: number;
  paymentMethod: PaymentMethod;
  discount: number;
  subtotal: number;
  total: number;
  status: OrderStatus;
  trackingCode?: string;
  items: OrderItemSnapshot[];
}
