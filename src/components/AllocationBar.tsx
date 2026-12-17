import React from 'react';
import { AssetSector } from '../types/wealth';
import { formatCurrency } from '../utils/advisorEngine';

interface AllocationSegment {
  sector: AssetSector | 'Cash';
  value: number;
  percentage: number;
}

const SECTOR_COLORS: Record<AssetSector | 'Cash', string> = {
  'Broad ETFs': '#047857',
  Technology: '#0f766e',
  Communication: '#0369a1',
  Consumer: '#b45309',
  Healthcare: '#4338ca',
  Financials: '#334155',
  Industrials: '#6d28d9',
  Energy: '#15803d',
  'Real Estate': '#be123c',
  Utilities: '#0e7490',
  Cash: '#94a3b8',
};

interface AllocationBarProps {
  segments: AllocationSegment[];
}

export const AllocationBar: React.FC<AllocationBarProps> = ({ segments }) => {
  if (segments.length === 0) {
    return (
      <div className="text-sm text-slate-500 py-3">
        No asset allocation to display yet.
      </div>
    );
  }

  return (
    <div>
      <div
        className="w-full h-3 rounded-md overflow-hidden flex bg-slate-100 border border-slate-200"
        role="img"
        aria-label="Portfolio allocation by category"
      >
        {segments.map((seg) => (
          <div
            key={seg.sector}
            style={{
              width: `${Math.max(seg.percentage, 1)}%`,
              backgroundColor: SECTOR_COLORS[seg.sector],
            }}
            title={`${seg.sector}: ${seg.percentage.toFixed(1)}%`}
          />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2.5">
        {segments.map((seg) => (
          <div key={seg.sector} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: SECTOR_COLORS[seg.sector] }}
                aria-hidden="true"
              />
              <span className="text-slate-700 font-medium truncate">{seg.sector}</span>
            </div>
            <span className="font-mono text-slate-600 tabular-nums shrink-0">
              {seg.percentage.toFixed(1)}% · {formatCurrency(seg.value, 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
