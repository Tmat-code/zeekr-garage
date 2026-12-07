'use client';

import { useOrdbog } from '@/lib/i18n/klient';

// P98: boksen "Vis som meddelelse øverst på siden" (kun staben, kun i Nyt fra
// admin). Bruges ved Ny tråd og på selve tråden. Kontrolleret komponent.
export type MeddelelseVaerdi = { til: boolean; fra: string; tilDato: string; proeve: boolean };

export default function MeddelelseFelt({
  v,
  onChange,
  proeveTilladt,
  disabled = false,
  visTekst = true,
}: {
  v: MeddelelseVaerdi;
  onChange: (v: MeddelelseVaerdi) => void;
  proeveTilladt: boolean;
  disabled?: boolean;
  visTekst?: boolean;
}) {
  const m = useOrdbog().meddelelse;
  const saet = (d: Partial<MeddelelseVaerdi>) => onChange({ ...v, ...d });
  const dato =
    'min-h-[40px] rounded-lg border border-grafit-200 bg-white px-2.5 text-sm text-grafit-900 focus:border-kobber-500 focus:outline-none focus:ring-2 focus:ring-kobber-200';

  return (
    <div
      className={`rounded-xl border p-4 ${v.til ? 'border-kobber-300 bg-kobber-50' : 'border-grafit-200 bg-white'}`}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 accent-kobber-600"
          checked={v.til}
          disabled={disabled}
          onChange={(e) => saet({ til: e.target.checked })}
        />
        <span>
          <span className="block text-[15px] font-semibold text-grafit-900">{m.boksTitel}</span>
          {visTekst && <span className="mt-1 block text-sm leading-relaxed text-grafit-600">{m.boksTekst}</span>}
        </span>
      </label>
      {v.til && (
        <div className="ml-8 mt-3 space-y-3 text-sm text-grafit-800">
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col gap-1 text-[13px] font-semibold">
              {m.fra}
              <input
                type="date"
                className={dato}
                value={v.fra}
                disabled={disabled}
                onChange={(e) => saet({ fra: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-[13px] font-semibold">
              {m.til}
              <input
                type="date"
                className={dato}
                value={v.tilDato}
                min={v.fra || undefined}
                disabled={disabled}
                onChange={(e) => saet({ tilDato: e.target.value })}
              />
            </label>
          </div>
          {proeveTilladt && (
            <div className="space-y-2">
              <label className="flex min-h-[32px] items-center gap-2.5">
                <input
                  type="radio"
                  className="h-[18px] w-[18px] accent-kobber-600"
                  checked={!v.proeve}
                  disabled={disabled}
                  onChange={() => saet({ proeve: false })}
                />
                {m.alle}
              </label>
              <label className="flex min-h-[32px] items-center gap-2.5">
                <input
                  type="radio"
                  className="h-[18px] w-[18px] accent-kobber-600"
                  checked={v.proeve}
                  disabled={disabled}
                  onChange={() => saet({ proeve: true })}
                />
                <span>
                  {m.proeve} <span className="text-xs text-grafit-500">{m.kunSuperadmin}</span>
                </span>
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
