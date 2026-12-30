import React, { useEffect, useState } from 'react';

export interface FlyingCartItem {
  id: number;
  image: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface CartFlyOverlayProps {
  items: FlyingCartItem[];
}

const FlyingParcel: React.FC<{ item: FlyingCartItem }> = ({ item }) => {
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setLaunched(true);
      });
    });
    return () => cancelAnimationFrame(raf1);
  }, []);

  const dx = item.endX - item.startX;
  const dy = item.endY - item.startY;

  return (
    <div
      className="pointer-events-none fixed top-0 left-0 z-[100]"
      style={{
        transform: launched
          ? `translate3d(${item.startX + dx}px, ${item.startY + dy}px, 0)`
          : `translate3d(${item.startX}px, ${item.startY}px, 0)`,
        // Separate X & Y timing curves create an authentic upward parabolic arc into the cart!
        transition: launched
          ? 'transform 660ms cubic-bezier(0.22, 0.85, 0.32, 1)'
          : 'none',
      }}
    >
      <div
        style={{
          transform: launched
            ? 'translate(-50%, -50%) scale(0.26) rotate(14deg)'
            : 'translate(-50%, -50%) scale(1.08) rotate(-4deg)',
          opacity: launched ? 0.18 : 1,
          transition: launched
            ? 'transform 660ms cubic-bezier(0.32, 0, 0.2, 1), opacity 660ms ease-in'
            : 'none',
        }}
        className="relative flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#1BB3F5] bg-[#0B101A]/95 p-2 shadow-[0_0_32px_rgba(27,179,245,0.65)] backdrop-blur-md"
      >
        <img
          src={item.image}
          alt=""
          className="max-h-full w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
        />
        <span className="absolute -inset-2 rounded-3xl border border-[#1BB3F5]/45 blur-[2px]" />
      </div>
    </div>
  );
};

export const CartFlyOverlay: React.FC<CartFlyOverlayProps> = ({ items }) => {
  if (items.length === 0) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      {items.map((item) => (
        <FlyingParcel key={item.id} item={item} />
      ))}
    </div>
  );
};
