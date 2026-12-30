import React, { useState } from 'react';
import { Truck, Clock } from 'lucide-react';
import { ShippingConfig, ShippingZoneId } from '../types/store';
import { ARGENTINA_PROVINCES, CORDOBA_CITIES, formatARS } from '../data/initialData';
import { CustomSelect } from './CustomSelect';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface ShippingCalculatorProps {
  shippingConfig: ShippingConfig;
}

export const ShippingCalculator: React.FC<ShippingCalculatorProps> = ({ shippingConfig }) => {
  const [province, setProvince] = useState('Córdoba');
  const [city, setCity] = useState('Córdoba Capital');
  const { ref, visible } = useScrollReveal();

  const isCordoba = province === 'Córdoba';
  const isCordobaCapital = isCordoba && city === 'Córdoba Capital';

  const applicableZones: ShippingZoneId[] = isCordoba
    ? isCordobaCapital
      ? ['cordoba_capital', 'cordoba_retiro']
      : ['cordoba_interior', 'cordoba_retiro']
    : ['nacional_andreani', 'nacional_correo'];

  return (
    <section
      id="envios"
      ref={ref}
      className={`border-t border-[var(--border-subtle)] py-24 reveal-up ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Narrative */}
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Envíos a Córdoba y todo el país
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
              Despachamos en el día desde nuestro punto en Nueva Córdoba. Moto Express dentro de la
              ciudad, envío prioritario al interior provincial y cobertura nacional con Andreani y
              Correo Argentino.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <Truck className="h-5 w-5 shrink-0 text-[#1BB3F5]" />
              <p className="text-xs text-[var(--text-secondary)]">
                Envío sin cargo en compras superiores a{' '}
                <strong className="text-[var(--text-primary)]">
                  {formatARS(shippingConfig.freeShippingThreshold)}
                </strong>
                .
              </p>
            </div>
          </div>

          {/* Right Custom Selectors (zero native dark-on-dark select bug!) */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                  Provincia
                </label>
                <CustomSelect
                  value={province}
                  options={ARGENTINA_PROVINCES}
                  onChange={(next) => {
                    setProvince(next);
                    setCity(next === 'Córdoba' ? 'Córdoba Capital' : '');
                  }}
                  ariaLabel="Provincia"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                  Localidad
                </label>
                {isCordoba ? (
                  <CustomSelect
                    value={city}
                    options={CORDOBA_CITIES}
                    onChange={setCity}
                    ariaLabel="Localidad"
                  />
                ) : (
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ej: Rosario, Palermo, Mendoza..."
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#1BB3F5] focus:outline-none"
                  />
                )}
              </div>
            </div>

            <div className="mt-5 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              {applicableZones.map((zoneId) => {
                const rate = shippingConfig.rates[zoneId];
                return (
                  <div
                    key={zoneId}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {rate.label}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                        <Clock className="h-3 w-3 text-[#1BB3F5]" />
                        <span>{rate.eta}</span>
                        <span className="hidden sm:inline">· {rate.subtitle}</span>
                      </div>
                    </div>
                    <div className="shrink-0 font-display text-base font-bold text-[#1BB3F5]">
                      {rate.price === 0 ? 'Gratis' : formatARS(rate.price)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
