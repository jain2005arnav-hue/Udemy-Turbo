import type { CSSProperties } from 'react';
import { sliderProgress } from '../lib/utils';

export interface RangeRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
  onCommit?: () => void;
}

export function RangeRow({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  onCommit,
}: RangeRowProps) {
  const progressStyle = {
    ['--progress' as string]: sliderProgress(value, min, max),
  } as CSSProperties;

  return (
    <div className="control-row">
      <label htmlFor={id} className="control-label">
        {label}
      </label>
      <input
        type="range"
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        style={progressStyle}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        onBlur={onCommit}
      />
      <output htmlFor={id} className="control-val" id={`${id}Val`}>
        {`${value}${unit}`}
      </output>
    </div>
  );
}
