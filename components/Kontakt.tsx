'use client';

// P96b: kontakten (iOS-agtig switch) i Min garages indstillingsliste - samme
// mål og farver som P93b's push-kontakt (60x44 trykflade, kobber når til).
export default function Kontakt({
  til,
  onClick,
  disabled = false,
  laast = false,
  arbejder = false,
  label,
  labelledBy,
  describedBy,
}: {
  til: boolean;
  onClick: () => void;
  disabled?: boolean;
  laast?: boolean;
  arbejder?: boolean;
  label?: string;
  labelledBy?: string;
  describedBy?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={til}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onClick}
      className="relative h-11 w-[60px] flex-none cursor-pointer border-0 bg-transparent p-0 disabled:cursor-not-allowed"
    >
      <span
        className={`absolute left-1 top-2 h-7 w-[52px] rounded-full transition-colors ${
          til ? 'bg-kobber-600' : laast ? 'bg-grafit-200' : 'bg-grafit-400'
        } ${arbejder || (disabled && !laast) ? 'opacity-60' : ''}`}
      />
      <span
        className={`absolute left-[7px] top-[11px] h-[22px] w-[22px] rounded-full bg-white shadow transition-transform ${
          til ? 'translate-x-6' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
