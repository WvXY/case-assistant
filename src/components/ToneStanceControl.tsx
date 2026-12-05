import { TONE_STAGES, type ToneDimension } from '@/shared/toneStages';

interface ToneStanceControlProps {
  title: string;
  /** 0 to 100, in steps of 25. */
  value: number;
  onChange: (value: number) => void;
  type?: ToneDimension;
}

/** Five-step tone slider with the current step named above it. */
export function ToneStanceControl({ title, value, onChange, type = 'directness' }: ToneStanceControlProps) {
  const steps = TONE_STAGES[type];
  const active = steps.reduce((prev, curr) => (Math.abs(curr.value - value) < Math.abs(prev.value - value) ? curr : prev), steps[2]);

  return (
    <div title={active.desc}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground truncate">{active.badgeTitle}</span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        step="25"
        value={active.value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={title}
        aria-valuetext={active.badgeTitle}
        className="my-2.5 block w-full appearance-none cursor-pointer bg-input"
      />
      <div className="flex justify-between text-[12px] text-muted-foreground">
        <span>{steps[0].pillLabel}</span>
        <span>{steps[4].pillLabel}</span>
      </div>
    </div>
  );
}
