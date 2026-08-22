import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { ChartSkeleton } from '../ui/skeleton';
import { EmptyState } from '../ui/empty-state';

export interface ChartDataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export interface AreaChartProps {
  data: ChartDataPoint[];
  height?: number;
  title?: string;
  subtitle?: string;
  valueFormatter?: (val: number) => string;
  color?: string;
  isLoading?: boolean;
  className?: string;
}

export function AreaChart({
  data,
  height = 240,
  title,
  subtitle,
  valueFormatter = (v) => v.toLocaleString(),
  color = '#4f46e5', // Indigo
  isLoading = false,
  className,
}: AreaChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (isLoading) return <ChartSkeleton height={height} />;
  if (!data || data.length === 0) {
    return (
      <div
        className={cn(
          'p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center',
          className
        )}
        style={{ minHeight: height }}
      >
        <EmptyState title="Belum Ada Data Grafik" description="Data historis belum tersedia untuk periode ini." />
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const maxVal = Math.max(...values, 1) * 1.15;
  const minVal = 0;

  const width = 600;
  const graphHeight = 160;
  const paddingX = 30;
  const paddingY = 20;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1 || 1)) * (width - paddingX * 2);
    const y = graphHeight - paddingY - ((d.value - minVal) / (maxVal - minVal)) * (graphHeight - paddingY * 2);
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x},${graphHeight} L ${points[0].x},${graphHeight} Z`;

  return (
    <div
      className={cn(
        'p-5 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between overflow-hidden',
        className
      )}
    >
      {(title || subtitle) && (
        <div className="flex justify-between items-start mb-4">
          <div>
            {title && (
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {title}
              </h4>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          {hoverIndex !== null && data[hoverIndex] && (
            <div className="text-right">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {valueFormatter(data[hoverIndex].value)}
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {data[hoverIndex].label}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="relative w-full overflow-hidden" style={{ height }}>
        <svg
          viewBox={`0 0 ${width} ${graphHeight}`}
          className="w-full h-full overflow-visible select-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1={paddingX} y1={graphHeight - paddingY} x2={width - paddingX} y2={graphHeight - paddingY} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
          <line x1={paddingX} y1={(graphHeight - paddingY) / 2} x2={width - paddingX} y2={(graphHeight - paddingY) / 2} stroke="currentColor" className="text-slate-100 dark:text-slate-800/50" strokeDasharray="3 3" />

          {/* Area Fill */}
          <path d={areaD} fill="url(#areaGradient)" />

          {/* Line Path */}
          <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Interaction Dots */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoverIndex === idx ? 5 : 3}
                fill={hoverIndex === idx ? color : '#ffffff'}
                stroke={color}
                strokeWidth={hoverIndex === idx ? 2 : 1.5}
                className="transition-all duration-150 cursor-pointer"
              />
              <rect
                x={pt.x - 15}
                y={0}
                width={30}
                height={graphHeight}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(idx)}
                onMouseLeave={() => setHoverIndex(null)}
                className="cursor-pointer"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* X-axis Labels */}
      <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono pt-2 border-t border-slate-100 dark:border-slate-800">
        {data.map((d, i) => (
          <span key={i} className={cn(hoverIndex === i && 'text-indigo-600 font-bold')}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BarChart({
  data,
  height = 240,
  title,
  subtitle,
  valueFormatter = (v) => v.toLocaleString(),
  color = '#4f46e5',
  isLoading = false,
  className,
}: AreaChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (isLoading) return <ChartSkeleton height={height} />;
  if (!data || data.length === 0) return null;

  const maxVal = Math.max(...data.map((d) => d.value), 1) * 1.15;

  return (
    <div
      className={cn(
        'p-5 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between overflow-hidden',
        className
      )}
    >
      {(title || subtitle) && (
        <div className="flex justify-between items-start mb-4">
          <div>
            {title && (
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {title}
              </h4>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          {hoverIndex !== null && data[hoverIndex] && (
            <div className="text-right">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {valueFormatter(data[hoverIndex].value)}
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {data[hoverIndex].label}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-end justify-between gap-2 sm:gap-4 h-40 pt-4 px-2">
        {data.map((d, i) => {
          const heightPercent = Math.max(8, (d.value / maxVal) * 100);
          const isHovered = hoverIndex === i;

          return (
            <div
              key={i}
              className="flex-1 flex flex-col items-center gap-2 h-full justify-end group cursor-pointer"
              onMouseEnter={() => setHoverIndex(i)}
              onMouseLeave={() => setHoverIndex(null)}
            >
              <div className="w-full relative flex items-end justify-center h-full">
                <div
                  className={cn(
                    'w-full max-w-[36px] rounded-t-lg transition-all duration-200',
                    isHovered
                      ? 'bg-indigo-600 dark:bg-indigo-500 shadow-md scale-y-105'
                      : 'bg-indigo-200/70 dark:bg-indigo-900/60 hover:bg-indigo-400'
                  )}
                  style={{ height: `${heightPercent}%` }}
                />
              </div>
              <span
                className={cn(
                  'text-[10px] font-mono transition-colors',
                  isHovered ? 'text-indigo-600 font-bold' : 'text-slate-400'
                )}
              >
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  title,
  subtitle,
  valueFormatter = (v) => v.toLocaleString(),
  className,
}: {
  data: { label: string; value: number; color: string }[];
  title?: string;
  subtitle?: string;
  valueFormatter?: (v: number) => string;
  className?: string;
}) {
  const total = data.reduce((acc, d) => acc + d.value, 0) || 1;
  let cumulativeAngle = 0;

  return (
    <div
      className={cn(
        'p-5 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between',
        className
      )}
    >
      {(title || subtitle) && (
        <div className="mb-4">
          {title && (
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {title}
            </h4>
          )}
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-2">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            {data.map((item, idx) => {
              const fraction = item.value / total;
              const dashArray = `${fraction * 251.2} 251.2`;
              const dashOffset = -cumulativeAngle * 251.2;
              cumulativeAngle += fraction;

              return (
                <circle
                  key={idx}
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke={item.color}
                  strokeWidth="14"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-300"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-semibold text-slate-400">Total</span>
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{valueFormatter(total)}</span>
          </div>
        </div>

        <div className="space-y-2 flex-1 w-full text-xs">
          {data.map((item, idx) => {
            const pct = Math.round((item.value / total) * 100);
            return (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{valueFormatter(item.value)}</span>
                  <span className="text-slate-400 text-[11px]">({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Sparkline({
  data,
  color = '#4f46e5',
  width = 80,
  height = 24,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / (max - min || 1)) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible inline-block">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
