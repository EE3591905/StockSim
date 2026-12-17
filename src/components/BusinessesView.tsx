import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  TrendingUp,
  Users,
  Megaphone,
  Pause,
  Play,
  DollarSign,
  Plus,
  FastForward,
  Sparkles,
  Wrench,
  MapPin,
} from 'lucide-react';
import { BUSINESS_BLUEPRINTS, computeBusinessEconomics } from '../data/businessData';
import { DEFAULT_REGION_ID, MAP_REGIONS, getMapRegion } from '../data/mapRegions';
import {
  BusinessBlueprint,
  BusinessStrategy,
  MapRegionId,
  OwnedBusiness,
  PortfolioState,
} from '../types/wealth';
import { formatCurrency, formatSignedCurrency, formatSimTimeline } from '../utils/advisorEngine';

interface BusinessesViewProps {
  state: PortfolioState;
  formattedClock: string;
  onStartBusiness: (blueprint: BusinessBlueprint, customName: string, regionId: MapRegionId) => void;
  onUpgradeBusiness: (businessId: string, kind: 'ops' | 'staff' | 'marketing') => void;
  onMaintainBusiness: (businessId: string) => void;
  onChangeStrategy: (businessId: string, strategy: BusinessStrategy) => void;
  onTogglePauseBusiness: (businessId: string) => void;
  onSellBusiness: (businessId: string) => void;
  onSimulateDays: (days: number) => void;
  onOpenTrade: () => void;
  onNavigateMap: () => void;
}

const STRATEGIES: { id: BusinessStrategy; label: string; hint: string }[] = [
  { id: 'Steady', label: 'Steady', hint: 'Balanced margin · cushions dips' },
  { id: 'Growth', label: 'Growth', hint: '+16% sales · +18% overhead' },
  { id: 'Lean', label: 'Lean', hint: '-18% overhead · -10% sales' },
];

export const BusinessesView: React.FC<BusinessesViewProps> = ({
  state,
  formattedClock,
  onStartBusiness,
  onUpgradeBusiness,
  onMaintainBusiness,
  onChangeStrategy,
  onTogglePauseBusiness,
  onSellBusiness,
  onSimulateDays,
  onOpenTrade,
  onNavigateMap,
}) => {
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [selectedRegions, setSelectedRegions] = useState<Record<string, MapRegionId>>({});
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);
  const simTimeline = formatSimTimeline(state.marketDayOffset);

  const businesses = state.businesses ?? [];

  const aggregateStats = useMemo(() => {
    let activeCount = 0;
    let dailyNet = 0;
    let totalEquity = 0;

    for (const biz of businesses) {
      const econ = computeBusinessEconomics(biz, state.activeEvent);
      totalEquity += econ.sellValuation;
      if (!biz.isPaused) {
        activeCount += 1;
        dailyNet += econ.dailyNetProfit;
      }
    }

    return {
      activeCount,
      pausedCount: businesses.length - activeCount,
      dailyNet: Number(dailyNet.toFixed(2)),
      totalEquity,
    };
  }, [businesses, state.activeEvent]);

  const handleLaunch = (bp: BusinessBlueprint) => {
    const chosenName = (customNames[bp.id] ?? '').trim() || bp.defaultName;
    const chosenRegion = selectedRegions[bp.id] ?? DEFAULT_REGION_ID;
    onStartBusiness(bp, chosenName, chosenRegion);
    setCustomNames((prev) => ({ ...prev, [bp.id]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Business Portfolio KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Owned Businesses</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {businesses.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {aggregateStats.activeCount} operating
            {aggregateStats.pausedCount > 0 ? ` · ${aggregateStats.pausedCount} paused` : ''}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Est. Daily Profit (After Tax)</div>
          <div
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              aggregateStats.dailyNet >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatSignedCurrency(aggregateStats.dailyNet)}
            <span className="text-sm font-normal text-slate-500">/day</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            ~{formatCurrency(aggregateStats.dailyNet * 30, 0)} per month
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Business Equity Value</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(aggregateStats.totalEquity, 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Equipment + earnings multiple
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Lifetime Net Profit</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(state.totalBusinessProfit ?? 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            After rent, payroll &amp; 18% tax
          </div>
        </div>
      </section>

      {/* Operating Action Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            <span>{formattedClock}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-medium text-slate-700">
              Year {simTimeline.yearNumber}, Day {simTimeline.dayOfYear}
            </span>
            <span> ({simTimeline.totalDays} days elapsed · {simTimeline.formattedDate})</span>
          </div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-900">
            Business Operations &amp; Cash Flow Desk
          </h2>
          <p className="text-xs text-slate-600">
            {state.activeEvent
              ? `Active news: "${state.activeEvent.title}"${state.activeEvent.businessEffectNote ? ` — ${state.activeEvent.businessEffectNote}` : ''}`
              : 'New businesses start at 55% customer reputation and ramp up over weeks. Keep facility condition healthy to maximize profit.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSimulateDays(1)}
            disabled={businesses.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+1 Day</span>
          </button>
          <button
            type="button"
            onClick={() => onSimulateDays(7)}
            disabled={businesses.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>+1 Week</span>
          </button>
          <button
            type="button"
            onClick={() => onSimulateDays(30)}
            disabled={businesses.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>+1 Month</span>
          </button>
          <button
            type="button"
            onClick={() => onSimulateDays(365)}
            disabled={businesses.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <DollarSign className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+1 Year Profit</span>
          </button>
        </div>
      </section>

      {/* Owned Businesses Management Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              My Businesses ({businesses.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track customer reputation, facility wear, payroll, taxes, and equity valuation as your companies mature
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            Spendable Cash: {formatCurrency(state.cash)}
          </span>
        </div>

        {businesses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
            <Briefcase className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">
              You haven&apos;t launched any businesses yet
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Use your simulated cash ({formatCurrency(state.cash, 0)}) below to launch a coffee roastery, detailing fleet, SaaS studio, or solar company that compounds over months and years.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {businesses.map((biz: OwnedBusiness) => {
              const econ = computeBusinessEconomics(biz, state.activeEvent);
              const newsDeltaPct = Math.round((econ.marketMultiplier - 1) * 100);
              const rep = Math.round(biz.reputation ?? 55);
              const cond = Math.round(biz.condition ?? 100);
              const daysActive = biz.daysActive ?? 0;
              const ageYears = Math.floor(daysActive / 365);
              const ageDays = daysActive % 365;
              const ageLabel = ageYears > 0 ? `${ageYears}y ${ageDays}d active` : `${ageDays}d active`;

              const canUpgradeOps = biz.level < 5 && state.cash >= econ.upgradeOpsCost;
              const canHireStaff = biz.staffCount < 10 && state.cash >= econ.hireStaffCost;
              const canUpgradeMarketing =
                biz.marketingLevel < 6 && state.cash >= econ.marketingCost;
              const needsMaintenance = cond < 95 && econ.maintenanceCost > 0;

              return (
                <article
                  key={biz.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500">
                          {biz.sector}
                          <span aria-hidden="true"> · </span>
                          <span className="font-medium text-slate-700">{econ.regionName}</span>
                          <span className="font-mono">
                            {' '}
                            ({econ.regionRevMultiplier.toFixed(2)}x sales / {econ.regionCostMultiplier.toFixed(2)}x rent)
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">Lv {biz.level}/5</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">{ageLabel}</span>
                          {newsDeltaPct !== 0 && !biz.isPaused && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span
                                className={`font-mono font-medium ${
                                  newsDeltaPct > 0 ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                {newsDeltaPct > 0 ? `+${newsDeltaPct}%` : `${newsDeltaPct}%`} news
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                          {biz.name}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[11px] text-slate-500">
                          Net Profit / Day ({econ.netMarginPercent}% margin)
                        </div>
                        <div
                          className={`font-mono text-base font-semibold tabular-nums ${
                            biz.isPaused
                              ? 'text-slate-400'
                              : econ.dailyNetProfit >= 0
                                ? 'text-emerald-700'
                                : 'text-red-700'
                          }`}
                        >
                          {biz.isPaused ? '$0.00 (Paused)' : formatSignedCurrency(econ.dailyNetProfit)}
                        </div>
                      </div>
                    </div>

                    {/* P&L Breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div>
                        <div className="text-slate-500">Daily Sales</div>
                        <div className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                          {formatCurrency(econ.dailyRevenue, 0)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Overhead &amp; Pay</div>
                        <div className="mt-0.5 font-mono font-medium text-slate-800 tabular-nums">
                          -{formatCurrency(econ.operatingCost + econ.payrollCost, 0)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Est. Tax (18%)</div>
                        <div className="mt-0.5 font-mono font-medium text-slate-700 tabular-nums">
                          -{formatCurrency(econ.estimatedTax, 0)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Sale Value</div>
                        <div className="mt-0.5 font-mono font-medium text-emerald-700 tabular-nums">
                          {formatCurrency(econ.sellValuation, 0)}
                        </div>
                      </div>
                    </div>

                    {/* Reputation & Equipment Condition */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono tabular-nums">
                          <span className="font-sans text-slate-600">Customer Reputation</span>
                          <span className="font-semibold text-slate-900">{rep}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all"
                            style={{ width: `${rep}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono tabular-nums">
                          <span className="font-sans text-slate-600">Facility &amp; Equipment</span>
                          <span
                            className={`font-semibold ${
                              cond < 65 ? 'text-amber-700' : 'text-slate-900'
                            }`}
                          >
                            {cond}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              cond < 65 ? 'bg-amber-500' : 'bg-slate-700'
                            }`}
                            style={{ width: `${cond}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Operating Strategy */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-700">Operating Strategy</span>
                        <span className="text-slate-500">
                          {STRATEGIES.find((s) => s.id === biz.strategy)?.hint}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                        {STRATEGIES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onChangeStrategy(biz.id, s.id)}
                            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                              biz.strategy === s.id
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Upgrade & Maintenance Levers */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canUpgradeOps}
                        onClick={() => onUpgradeBusiness(biz.id, 'ops')}
                        className={`p-2.5 text-left border rounded-lg transition-colors ${
                          biz.level >= 5
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800 cursor-default'
                            : canUpgradeOps
                              ? 'bg-white border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/40'
                              : 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-900">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>{biz.level >= 5 ? 'Max Ops' : 'Expand Ops'}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600 tabular-nums">
                          {biz.level >= 5
                            ? 'Lv 5/5 Complete'
                            : `${formatCurrency(econ.upgradeOpsCost, 0)} · +16% cap`}
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!canHireStaff}
                        onClick={() => onUpgradeBusiness(biz.id, 'staff')}
                        className={`p-2.5 text-left border rounded-lg transition-colors ${
                          biz.staffCount >= 10
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800 cursor-default'
                            : canHireStaff
                              ? 'bg-white border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/40'
                              : 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-900">
                          <Users className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>{biz.staffCount >= 10 ? 'Full Crew' : `Hire Staff (${biz.staffCount}/10)`}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600 tabular-nums">
                          {biz.staffCount >= 10
                            ? '10 Team Members'
                            : `${formatCurrency(econ.hireStaffCost, 0)} · +payroll`}
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!canUpgradeMarketing}
                        onClick={() => onUpgradeBusiness(biz.id, 'marketing')}
                        className={`p-2.5 text-left border rounded-lg transition-colors ${
                          biz.marketingLevel >= 6
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800 cursor-default'
                            : canUpgradeMarketing
                              ? 'bg-white border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/40'
                              : 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-900">
                          <Megaphone className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>{biz.marketingLevel >= 6 ? 'Top Brand' : `Marketing (${biz.marketingLevel}/6)`}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600 tabular-nums">
                          {biz.marketingLevel >= 6
                            ? 'Lv 6 Brand Reach'
                            : `${formatCurrency(econ.marketingCost, 0)} · +rep/sales`}
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!needsMaintenance || state.cash < econ.maintenanceCost}
                        onClick={() => onMaintainBusiness(biz.id)}
                        className={`p-2.5 text-left border rounded-lg transition-colors ${
                          !needsMaintenance
                            ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                            : state.cash >= econ.maintenanceCost
                              ? 'bg-amber-50/70 border-amber-300 hover:bg-amber-100/70'
                              : 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-900">
                          <Wrench className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                          <span>{needsMaintenance ? 'Maintain & Repair' : 'Good Condition'}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600 tabular-nums">
                          {needsMaintenance
                            ? `${formatCurrency(econ.maintenanceCost, 0)} · Restore 100%`
                            : `${cond}% condition`}
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Footer Controls */}
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onTogglePauseBusiness(biz.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        {biz.isPaused ? (
                          <>
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Resume Operations</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pause Operations</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={onNavigateMap}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Move on Map</span>
                      </button>
                    </div>

                    {confirmSellId === biz.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSellBusiness(biz.id);
                            setConfirmSellId(null);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg whitespace-nowrap shrink-0"
                        >
                          Confirm Sale ({formatCurrency(econ.sellValuation, 0)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmSellId(null)}
                          className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmSellId(biz.id)}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        Sell Company ({formatCurrency(econ.sellValuation, 0)})
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Start a New Business Catalog */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Start a New Business</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Realistic startup capital, operating overhead, corporate taxes, and multi-month payback windows
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTrade}
            className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0"
          >
            Sell stocks to fund a startup
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {BUSINESS_BLUEPRINTS.map((bp) => {
            const chosenRegionId = selectedRegions[bp.id] ?? DEFAULT_REGION_ID;
            const reg = getMapRegion(chosenRegionId);
            const locSalesMult = reg.sectorMultipliers[bp.sector] ?? 1.0;
            const locCostMult = reg.overheadMultiplier;

            // Compute realistic Day-1 net profit after launch ramp (55% rep), map location, & 18% tax
            const launchRev = bp.baseDailyRevenue * (0.65 + 0.55 * 0.55) * locSalesMult;
            const launchCost = bp.baseDailyUpkeep * locCostMult;
            const launchPreTax = launchRev - launchCost;
            const launchTax = launchPreTax > 0 ? launchPreTax * 0.18 : 0;
            const launchNet = Math.round(launchPreTax - launchTax);

            const fullRev = bp.baseDailyRevenue * 1.2 * locSalesMult;
            const fullPreTax = fullRev - launchCost;
            const fullNet = Math.round(fullPreTax - Math.max(0, fullPreTax * 0.18));

            const canAfford = state.cash >= bp.startupCost;
            const paybackDays =
              fullNet > 0 ? Math.ceil(bp.startupCost / fullNet) : 999;
            const paybackMonths = Math.max(1, Math.round(paybackDays / 30));
            const customName = customNames[bp.id] ?? '';

            return (
              <article
                key={bp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-slate-500">{bp.perkSummary}</div>
                    <div className="mt-1 flex items-baseline justify-between gap-3">
                      <h3 className="text-base font-semibold text-slate-900">{bp.defaultName}</h3>
                      <span className="font-mono text-base font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatCurrency(bp.startupCost, 0)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{bp.description}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200 text-xs">
                    <div>
                      <div className="text-slate-500">Launch / Mature</div>
                      <div
                        className={`mt-0.5 font-mono font-semibold tabular-nums ${
                          fullNet >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatCurrency(launchNet, 0)}–{formatCurrency(fullNet, 0)}/d
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Local Overhead</div>
                      <div className="mt-0.5 font-mono font-medium text-slate-800 tabular-nums">
                        {formatCurrency(launchCost, 0)}/d
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Est. Payback</div>
                      <div className="mt-0.5 font-mono font-medium text-slate-800 tabular-nums">
                        {fullNet > 0 ? `~${paybackMonths} mo (${paybackDays}d)` : 'Low margin'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div>
                    <label
                      htmlFor={`biz-loc-${bp.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Map Location ({locSalesMult.toFixed(2)}x sales · {locCostMult.toFixed(2)}x rent)
                    </label>
                    <select
                      id={`biz-loc-${bp.id}`}
                      value={chosenRegionId}
                      onChange={(e) =>
                        setSelectedRegions((prev) => ({
                          ...prev,
                          [bp.id]: e.target.value as MapRegionId,
                        }))
                      }
                      className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {MAP_REGIONS.map((r) => {
                        const rSales = r.sectorMultipliers[bp.sector] ?? 1.0;
                        return (
                          <option key={r.id} value={r.id}>
                            {r.name} ({rSales.toFixed(2)}x sales, {r.overheadMultiplier.toFixed(2)}x rent)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`biz-name-${bp.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Custom Company Name (optional)
                    </label>
                    <input
                      id={`biz-name-${bp.id}`}
                      type="text"
                      maxLength={42}
                      value={customName}
                      onChange={(e) =>
                        setCustomNames((prev) => ({ ...prev, [bp.id]: e.target.value }))
                      }
                      placeholder={bp.defaultName}
                      className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleLaunch(bp)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      canAfford
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {canAfford ? (
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {canAfford
                        ? `Launch Business (${formatCurrency(bp.startupCost, 0)})`
                        : `Need ${formatCurrency(bp.startupCost - state.cash, 0)} More Cash`}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
