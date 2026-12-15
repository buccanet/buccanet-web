interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Shows the state without letting the person change it, as for a setting only admins change. */
  disabled?: boolean;
}

const SWITCH = 'tap-zone relative h-6 w-11 shrink-0 rounded-full border transition active:brightness-95';
const TRACK = { on: 'border-accent bg-accent', off: 'border-line bg-raised' };
/** The knob slides by the track's width less its own, towards the end of the line in either direction. */
const KNOB = { on: 'translate-x-5 bg-on-accent rtl:-translate-x-5', off: 'bg-muted' };

/** A switch drawn by the app: a button with role switch, no native checkbox chrome. */
export const Toggle = ({ label, hint, checked, onChange, disabled = false }: ToggleProps) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <p className="text-label font-medium">{label}</p>
      {hint ? <p className="text-caption text-muted">{hint}</p> : null}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`${SWITCH} ${checked ? TRACK.on : TRACK.off} disabled:opacity-60`}
    >
      <span className={`absolute start-0.5 top-0.5 size-4.5 rounded-full transition ${checked ? KNOB.on : KNOB.off}`} />
    </button>
  </div>
);
