import React, { useMemo, useState } from 'react';
import { PricePoint } from '../types/wealth';
import { formatCurrency, formatPercent } from '../utils/advisorEngine';

interface PriceChartProps {
  data: PricePoint[];
  showBenchmark?: boolean;
  primaryLabel?: string;
  benchmarkLabel?: string;
  height?: number;
}

export const PriceChart: React.FC<PriceChartProps> = ({
  data,
  showBenchmark = false,
  primaryLabel = 'Stock Price',
  benchmarkLabel = 'S&P 500 (VOO)',
  height = 240,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 720;
  const padTop = 16;
  const padBottom = 24;
  const padLeft = 4;
  const padRight = 4;
  const chartHeight = height - padTop - padBottom;
  const chartWidth = width - padLeft - padRight;

  const { minVal, maxVal, isPositive, linePath, areaPath, benchPath, coords } = useMemo(() => {
    if (data.length === 0) {
      return {
        minVal: 0,
        maxVal: 100,
        isPositive: true,
        linePath: '',
        areaPath: '',
        benchPath: '',
        coords: [] as { x: number; y: number; benchY?: number }[],
      };
    }

    const allPrices = data.flatMap((d) =>
      showBenchmark && typeof d.benchmark === 'number' ? [d.price, d.benchmark] : [d.price]
    );
    const rawMin = Math.min(...allPrices);
    const rawMax = Math.max(...allPrices);
    const spread = Math.max(rawMax - rawMin, rawMax * 0.015, 1);
    const min = rawMin - spread * 0.12;
    const max = rawMax + spread * 0.12;

    const points = data.map((d, idx) => {
      const x =
        data.length === 1
          ? padLeft + chartWidth / 2
          : padLeft + (idx / (data.length - 1)) * chartWidth;
      const y = padTop + chartHeight - ((d.price - min) / (max - min)) * chartHeight;
      const benchY =
        showBenchmark && typeof d.benchmark === 'number'
          ? padTop + chartHeight - ((d.benchmark - min) / (max - min)) * chartHeight
          : undefined;
      return { x, y, benchY };
    });

    const line = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area =
      points.length > 0
        ? `${line} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + chartHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartHeight).toFixed(1)} Z`
        : '';

    const bench =
      showBenchmark && points.every((p) => typeof p.benchY === 'number')
        ? points
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${(p.benchY ?? 0).toFixed(1)}`)
            .join(' ')
        : '';

    const positive = data[data.length - 1].price >= data[0].price;

    return {
      minVal: min,
      maxVal: max,
      isPositive: positive,
      linePath: line,
      areaPath: area,
      benchPath: bench,
      coords: points,
    };
  }, [data, showBenchmark, chartHeight, chartWidth]);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center border border-slate-200 rounded-lg bg-slate-50 text-sm text-slate-500"
        style={{ height }}
      >
        No price history available.
      </div>
    );
  }

  const activeIdx = hoverIdx !== null && hoverIdx < data.length ? hoverIdx : data.length - 1;
  const activePoint = data[activeIdx];
  const activeCoord = coords[activeIdx];
  const firstVal = data[0].price;
  const periodChange = activePoint.price - firstVal;
  const periodChangePct = firstVal > 0 ? (periodChange / firstVal) * 100 : 0;

  const strokeColor = isPositive ? '#16a34a' : '#dc2626';
  const fillStart = isPositive ? 'rgba(22, 163, 74, 0.14)' : 'rgba(220, 38, 38, 0.12)';
  const gradientId = isPositive ? 'chart-grad-up' : 'chart-grad-down';

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || data.length <= 1) return;
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const ratio = Math.max(0, Math.min(1, (relX - padLeft) / chartWidth));
    const idx = Math.round(ratio * (data.length - 1));
    setHoverIdx(idx);
  };

  return (
    <div className="w-full select-none">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {formatCurrency(activePoint.price)}
          </span>
          <span
            className={`font-mono text-xs font-medium tabular-nums ${
              periodChange >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {periodChange >= 0 ? '+' : ''}
            {formatCurrency(periodChange)} ({formatPercent(periodChangePct)})
          </span>
          <span className="text-xs text-slate-500">
            {hoverIdx !== null ? activePoint.label : `Period through ${activePoint.label}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <span
              className="inline-block w-3 h-3 rounded-xs shrink-0"
              style={{ backgroundColor: strokeColor }}
              aria-hidden="true"
            />
            <span>
              {primaryLabel} ({isPositive ? 'Green = Up' : 'Red = Down'})
            </span>
          </span>
          {showBenchmark && benchPath && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-4 h-0 border-t-2 border-dashed border-slate-500 shrink-0"
                aria-hidden="true"
              />
              <span>
                Gray Dashed = {benchmarkLabel}
                {typeof activePoint.benchmark === 'number'
                  ? ` (${formatCurrency(activePoint.benchmark)})`
                  : ''}
              </span>
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible cursor-crosshair"
        style={{ height }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Interactive price performance chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillStart} />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal reference lines */}
        {[0.25, 0.5, 0.75].map((pct) => {
          const yPos = padTop + chartHeight * pct;
          return (
            <line
              key={pct}
              x1={padLeft}
              y1={yPos}
              x2={width - padRight}
              y2={yPos}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          );
        })}

        {/* Area fill */}
        <path d={areaPath} fill={`url(#${gradientId})`} />

        {/* Benchmark line */}
        {showBenchmark && benchPath && (
          <path
            d={benchPath}
            fill="none"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {/* Primary price line */}
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover crosshair */}
        {hoverIdx !== null && activeCoord && (
          <g>
            <line
              x1={activeCoord.x}
              y1={padTop}
              x2={activeCoord.x}
              y2={padTop + chartHeight}
              stroke="#94a3b8"
              strokeWidth="1"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="4.5"
              fill="#ffffff"
              stroke={strokeColor}
              strokeWidth="2.5"
            />
          </g>
        )}

        {/* X-axis start, middle, and end labels */}
        {[0, Math.floor((data.length - 1) / 2), data.length - 1]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((idx) => {
            const c = coords[idx];
            if (!c) return null;
            const anchor = idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle';
            return (
              <text
                key={idx}
                x={c.x}
                y={height - 4}
                textAnchor={anchor}
                className="fill-slate-400 text-[11px] font-mono"
              >
                {data[idx].label}
              </text>
            );
          })}
      </svg>

      <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
        <span>Range Low: {formatCurrency(minVal)}</span>
        <span>Range High: {formatCurrency(maxVal)}</span>
      </div>
    </div>
  );
};

interface SparklineProps {
  data: PricePoint[];
  positive: boolean;
}

export const Sparkline: React.FC<SparklineProps> = ({ data, positive }) => {
  const width = 88;
  const height = 28;
  if (data.length < 2) return null;

  const prices = data.map((d) => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = Math.max(max - min, 0.01);

  const path = prices
    .map((p, i) => {
      const x = (i / (prices.length - 1)) * width;
      const y = height - 3 - ((p - min) / range) * (height - 6);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke={positive ? '#16a34a' : '#dc2626'}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
