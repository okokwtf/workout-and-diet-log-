import React, { useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
}

interface Props {
  points: ChartPoint[];
  unit?: string;
  color?: string;
  emptyText?: string;
}

export const SimpleLineChart: React.FC<Props> = ({
  points,
  unit = '',
  color = '#10b981',
  emptyText = 'Not enough data yet'
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-36 flex items-center justify-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
        {emptyText}
      </div>
    );
  }

  const width = 320;
  const height = 120;
  const padX = 12;
  const padY = 14;

  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? width / 2 : padX + (i / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((p.value - min) / span) * (height - padY * 2);
    return { x, y, ...p };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaD =
    coords.length > 1
      ? `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`
      : '';

  const active = activeIdx !== null ? coords[activeIdx] : coords[coords.length - 1];

  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-zinc-400">{active.label}</span>
        <span className="font-semibold text-zinc-100">
          {Math.round(active.value * 10) / 10} {unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
        <defs>
          <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {areaD && <path d={areaD} fill={`url(#grad-${color.replace('#', '')})`} />}
        {coords.length > 1 && (
          <path d={pathD} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {coords.map((c, i) => (
          <circle
            key={i}
            cx={c.x}
            cy={c.y}
            r={activeIdx === i ? 4.5 : 3}
            fill={color}
            className="cursor-pointer"
            onMouseEnter={() => setActiveIdx(i)}
            onClick={() => setActiveIdx(i)}
          />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
        <span>Min: {Math.round(min * 10) / 10}{unit}</span>
        <span>Max: {Math.round(max * 10) / 10}{unit}</span>
      </div>
    </div>
  );
};
