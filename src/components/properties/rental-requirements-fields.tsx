'use client';

import { useId } from 'react';
import { GARANTIAS, GARANTIAS_LABELS, type Garantia } from '@/lib/validations/property';

export interface RentalRequirementsValue {
  amoblado: boolean;
  garantias: Garantia[];
  depositoMeses: string;
  duracionContratoMeses: string;
}

export const EMPTY_REQUIREMENTS: RentalRequirementsValue = {
  amoblado: false,
  garantias: [],
  depositoMeses: '',
  duracionContratoMeses: '',
};

/** Convierte el estado del formulario al formato de las server actions. */
export function requirementsToInput(v: RentalRequirementsValue) {
  return {
    amoblado: v.amoblado,
    garantias: v.garantias,
    depositoMeses: v.depositoMeses === '' ? null : Number(v.depositoMeses),
    duracionContratoMeses: v.duracionContratoMeses === '' ? null : Number(v.duracionContratoMeses),
  };
}

interface Props {
  value: RentalRequirementsValue;
  onChange: (value: RentalRequirementsValue) => void;
}

const labelClass = 'block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1';
const inputClass = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm';

export function RentalRequirementsFields({ value, onChange }: Props) {
  const uid = useId();
  const set = (patch: Partial<RentalRequirementsValue>) => onChange({ ...value, ...patch });

  const toggleGarantia = (g: Garantia) => {
    if (g === 'sin_garantia') {
      set({ garantias: value.garantias.includes('sin_garantia') ? [] : ['sin_garantia'] });
      return;
    }
    const sinSin = value.garantias.filter((x) => x !== 'sin_garantia');
    set({ garantias: sinSin.includes(g) ? sinSin.filter((x) => x !== g) : [...sinSin, g] });
  };

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className={labelClass}>Garantías que aceptás</legend>
        <p className="text-xs text-slate-500 mb-2">Marcá todas las que aceptes. Es lo primero que consultan los inquilinos.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {GARANTIAS.map((g) => (
            <label
              key={g}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-sm cursor-pointer transition ${
                value.garantias.includes(g) ? 'border-orange-500 bg-orange-50 text-slate-900' : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={value.garantias.includes(g)}
                onChange={() => toggleGarantia(g)}
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              {GARANTIAS_LABELS[g]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${uid}-deposito`} className={labelClass}>
            Depósito (meses)
          </label>
          <select
            id={`${uid}-deposito`}
            value={value.depositoMeses}
            onChange={(e) => set({ depositoMeses: e.target.value })}
            className={inputClass}
          >
            <option value="">Sin especificar</option>
            <option value="0">Sin depósito</option>
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'mes' : 'meses'}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-duracion`} className={labelClass}>
            Duración del contrato
          </label>
          <select
            id={`${uid}-duracion`}
            value={value.duracionContratoMeses}
            onChange={(e) => set({ duracionContratoMeses: e.target.value })}
            className={inputClass}
          >
            <option value="">A convenir</option>
            {[6, 12, 24, 36].map((n) => (
              <option key={n} value={n}>
                {n < 12 ? `${n} meses` : `${n / 12} ${n === 12 ? 'año' : 'años'}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={value.amoblado}
          onChange={(e) => set({ amoblado: e.target.checked })}
          className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
        />
        <span>
          <span className="font-semibold text-slate-800">Se alquila amoblado</span>
          <span className="block text-xs text-slate-500">Con muebles y equipamiento básico para vivir.</span>
        </span>
      </label>
    </div>
  );
}
