import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  Wallet,
  Clock,
  XCircle,
  Zap,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
} from 'lucide-react';
import { STORE_ITEMS } from '../data/storeItems';
import { computeBusinessEconomics } from '../data/businessData';
import {
  AdvisorInsight,
  MarketEvent,
  OrderSide,
  OrderType,
  PortfolioState,
  PortfolioSummary,
  StockAsset,
  Timeframe,
} from '../types/wealth';
import {
  buildPortfolioChartSeries,
  formatCurrency,
  formatPercent,
  formatShares,
  formatSignedCurrency,
  formatSimTimeline,
} from '../utils/advisorEngine';
import { PriceChart } from './PriceChart';
import { AllocationBar } from './AllocationBar';

interface OverviewViewProps {
  state: PortfolioState;
  assets: StockAsset[];
  summary: PortfolioSummary;
  insights: AdvisorInsight[];
  liveNewsEnabled: boolean;
  secondsToNextNews: number;
  formattedClock: string;
  onToggleLiveNews: () => void;
  onOpenTrade: (
    ticker?: string,
    side?: OrderSide,
    dollarAmount?: number,
    orderType?: OrderType
  ) => void;
  onOpenCash: () => void;
  onNavigateMarkets: (ticker?: string) => void;
  onNavigateRewards: () => void;
  onNavigateBusinesses: () => void;
  onNavigateMap: () => void;
  onSimulateDays: (days: number, event?: MarketEvent) => void;
  onTriggerRandomNews: () => void;
  onCancelOrder: (orderId: string) => void;
}

function getInvestorRank(totalWealth: number, itemCount: number): string {
  const score = totalWealth + itemCount * 10000;
  if (score >= 450000) return 'Wealth Legend';
  if (score >= 220000) return 'Property & Portfolio Pro';
  if (score >= 135000) return 'Dividend Builder';
  if (score >= 105000) return 'Savvy Investor';
  return 'Starter Builder';
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  state,
  assets,
  summary,
  insights,
  liveNewsEnabled,
  secondsToNextNews,
  formattedClock,
  onToggleLiveNews,
  onOpenTrade,
  onOpenCash,
  onNavigateMarkets,
  onNavigateRewards,
  onNavigateBusinesses,
  onNavigateMap,
  onSimulateDays,
  onTriggerRandomNews,
  onCancelOrder,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('1M');
  const [guideOpen, setGuideOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('stocksim_hide_guide') !== '1';
    } catch {
      return true;
    }
  });

  const toggleGuide = () => {
    setGuideOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('stocksim_hide_guide', next ? '0' : '1');
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const hasNewsWire = state.purchasedItemIds.includes('upgrade-news-flash');
  const newsProgressPct = Math.min(100, Math.max(2, Math.round(((240 - secondsToNextNews) / 240) * 100)));

  const chartSeries = useMemo(
    () => buildPortfolioChartSeries(state, assets, timeframe),
    [state, assets, timeframe]
  );

  const ownedPropertyValue = useMemo(
    () =>
      STORE_ITEMS.filter(
        (i) =>
          state.purchasedItemIds.includes(i.id) &&
          (i.category === 'Car' || i.category === 'Home' || i.category === 'Lifestyle')
      ).reduce((sum, item) => sum + item.price, 0),
    [state.purchasedItemIds]
  );

  const businessMetrics = useMemo(() => {
    const list = state.businesses ?? [];
    let equity = 0;
    let dailyProfit = 0;
    for (const biz of list) {
      const econ = computeBusinessEconomics(biz, state.activeEvent);
      equity += econ.sellValuation;
      if (!biz.isPaused) dailyProfit += econ.dailyNetProfit;
    }
    return { count: list.length, equity, dailyProfit };
  }, [state.businesses, state.activeEvent]);

  const openOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'OPEN'),
    [state.orders]
  );

  const rankTitle = getInvestorRank(
    summary.totalNetWorth + ownedPropertyValue + businessMetrics.equity,
    state.purchasedItemIds.length + businessMetrics.count
  );
  const simTimeline = formatSimTimeline(state.marketDayOffset);

  const playbookSteps = [
    {
      id: 'trade',
      done: state.orders.length > 0 || state.holdings.length > 1,
      title: '1. Invest or Day-Trade Stocks',
      tip: 'Put cash into ETFs or fast-moving stocks in Markets.',
      cta: 'Open Markets',
      onClick: () => onNavigateMarkets(),
    },
    {
      id: 'biz',
      done: (state.businesses?.length ?? 0) > 0,
      title: '2. Launch a Real Business',
      tip: 'Earn daily passive profit from coffee shops, solar installers, or SaaS.',
      cta: 'Start Business',
      onClick: onNavigateBusinesses,
    },
    {
      id: 'map',
      done: (state.businesses?.length ?? 0) > 0 || Object.keys(state.itemLocations ?? {}).length > 0,
      title: '3. Optimize on the World Map',
      tip: 'Match your business to hubs like Silicon Valley, Oklahoma City, or Tokyo.',
      cta: 'World Map',
      onClick: onNavigateMap,
    },
    {
      id: 'shop',
      done: state.purchasedItemIds.length > 0,
      title: '4. Buy Power-Ups, Cars & Homes',
      tip: 'Unlock 2x dividends, Breaking News Wire, and debt-free estates.',
      cta: 'Shop & Garage',
      onClick: onNavigateRewards,
    },
  ];
  const completedSteps = playbookSteps.filter((s) => s.done).length;

  return (
    <div className="space-y-6">
      {/* Live Random Market News (Every 4 Minutes) & Time Controls */}
      <section
        aria-label="Live market news and time simulation"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span className="font-sans font-semibold text-slate-800">{rankTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{formattedClock}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-700 font-medium">
              Year {simTimeline.yearNumber}, Day {simTimeline.dayOfYear}
            </span>
            <span>({simTimeline.totalDays}d total · {simTimeline.formattedDate})</span>
            <span aria-hidden="true">·</span>
            <span>
              {liveNewsEnabled
                ? `Next news in ${formatCountdown(secondsToNextNews)}`
                : 'Auto news paused'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onNavigateRewards}
              className="font-sans font-medium text-emerald-700 hover:underline"
            >
              {ownedPropertyValue > 0
                ? `${formatCurrency(ownedPropertyValue, 0)} in cars & homes`
                : 'Shop & Garage'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onNavigateBusinesses}
              className="font-sans font-medium text-emerald-700 hover:underline"
            >
              {businessMetrics.count > 0
                ? `${businessMetrics.count} biz (${formatSignedCurrency(businessMetrics.dailyProfit)}/d)`
                : 'Start a Business'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onNavigateMap}
              className="font-sans font-medium text-emerald-700 hover:underline"
            >
              World Map
            </button>
          </div>

          <div className="w-full max-w-md h-1 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-700"
              style={{ width: `${newsProgressPct}%` }}
            />
          </div>

          <h2 className="text-sm sm:text-base font-semibold text-slate-900">
            {state.activeEvent
              ? `Market News: ${state.activeEvent.title}`
              : 'Market News Desk — Random headlines break every 4 minutes'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {state.activeEvent
              ? state.activeEvent.summary
              : 'Watch live prices react, schedule trades ahead of the next 4-minute news drop, or fast-forward a day or week.'}
          </p>

          {state.activeEvent && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {Object.entries(state.activeEvent.sectorImpacts).map(([sector, pct]) => {
                const val = Number(pct ?? 0) * 100;
                const pos = val >= 0;
                return (
                  <span
                    key={sector}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded border tabular-nums ${
                      pos
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {pos ? '+' : ''}
                    {val.toFixed(1)}% {sector}
                  </span>
                );
              })}
            </div>
          )}

          {state.activeEvent?.businessEffectNote && (
            <p className="text-xs font-medium text-emerald-700">
              Business &amp; Map Effect: {state.activeEvent.businessEffectNote}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {state.activeEvent?.suggestedMove && (
            <button
              type="button"
              onClick={() =>
                onOpenTrade(
                  state.activeEvent!.suggestedMove!.ticker,
                  state.activeEvent!.suggestedMove!.side,
                  state.activeEvent!.suggestedMove!.dollarAmount
                )
              }
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>{state.activeEvent.suggestedMove.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          {hasNewsWire ? (
            <button
              type="button"
              onClick={onTriggerRandomNews}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Break News Now</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateRewards}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>Instant News ($2.4k)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSimulateDays(1)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            +1 Day
          </button>
          <button
            type="button"
            onClick={() => onSimulateDays(7)}
            className="px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            +1 Week
          </button>
          <button
            type="button"
            onClick={() => onSimulateDays(365)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            +1 Year
          </button>
          <button
            type="button"
            onClick={onToggleLiveNews}
            className={`px-3 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              liveNewsEnabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {liveNewsEnabled ? 'Live Market: On' : 'Live Market: Paused'}
          </button>
        </div>
      </section>

      {/* Interactive How-To & Next Best Moves Playbook */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={toggleGuide}
          className="w-full px-5 py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-semibold text-slate-900">
              How StockSim Works · Your Wealth Playbook
            </span>
            <span className="text-xs font-mono text-emerald-700 tabular-nums">
              {completedSteps}/4 completed
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 shrink-0">
            <span>{guideOpen ? 'Hide guide' : 'Show guide'}</span>
            {guideOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {guideOpen && (
          <div className="px-5 pb-4 pt-1 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {playbookSteps.map((step) => (
              <div
                key={step.id}
                className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 ${
                  step.done
                    ? 'bg-emerald-50/40 border-emerald-200/80'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    {step.done && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                    )}
                    <span>{step.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">{step.tip}</p>
                </div>
                <button
                  type="button"
                  onClick={step.onClick}
                  className="self-start text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
                >
                  {step.cta} →
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pending Scheduled / Limit Orders Strip (if any) */}
      {openOrders.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Queued Scheduled &amp; Limit Trades ({openOrders.length})</span>
            </span>
            <button
              type="button"
              onClick={() => onOpenTrade(undefined, 'BUY', 500, 'SCHEDULED')}
              className="text-emerald-700 hover:underline font-medium"
            >
              + Schedule Another
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {openOrders.slice(0, 3).map((ord) => (
              <div
                key={ord.id}
                className="py-2 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <span className="text-slate-700 font-mono tabular-nums">
                  <strong className="font-sans text-slate-900">
                    {ord.orderType === 'SCHEDULED' ? 'Scheduled' : 'Limit'} {ord.side} {ord.ticker}
                  </strong>
                  <span aria-hidden="true"> · </span>
                  {ord.orderType === 'SCHEDULED'
                    ? `${formatShares(ord.shares)} sh @ ${ord.scheduledLabel || 'scheduled'}`
                    : `${formatShares(ord.shares)} sh @ ${formatCurrency(ord.limitPrice ?? ord.pricePerShare)}`}
                </span>
                <button
                  type="button"
                  onClick={() => onCancelOrder(ord.id)}
                  className="inline-flex items-center gap-1 text-red-700 hover:underline whitespace-nowrap shrink-0"
                >
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4-column KPI Strip */}
      <section
        aria-label="Account summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Portfolio Net Worth</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalNetWorth)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {ownedPropertyValue + businessMetrics.equity > 0
              ? `+ ${formatCurrency(ownedPropertyValue + businessMetrics.equity, 0)} in garage & businesses`
              : `Invested ${formatCurrency(summary.investedValue, 0)}`}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Spendable Cash</span>
            <button
              type="button"
              onClick={onOpenCash}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              Add / Withdraw
            </button>
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(summary.cashValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {summary.cashPercentage.toFixed(1)}% cash · ready to trade or shop
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Today&apos;s Change</div>
          <div
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums flex items-center gap-1.5 ${
              summary.dayGainDollar >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {summary.dayGainDollar >= 0 ? (
              <TrendingUp className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span>{formatSignedCurrency(summary.dayGainDollar)}</span>
          </div>
          <div
            className={`mt-1 text-xs font-mono tabular-nums ${
              summary.dayGainDollar >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatPercent(summary.dayGainPercent)} vs previous close
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Total Return on Stocks</div>
          <div
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              summary.totalGainDollar >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatSignedCurrency(summary.totalGainDollar)}
          </div>
          <div
            className={`mt-1 text-xs font-mono tabular-nums ${
              summary.totalGainDollar >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatPercent(summary.totalGainPercent)} unrealized gain
          </div>
        </div>
      </section>

      {/* Main 2-column Workspace: Performance Chart + Advisor Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Portfolio Growth vs. Market
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compares your holdings against putting the same money into the S&amp;P 500
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Chart timeframe">
                {(['1D', '1W', '1M', '1Y'] as Timeframe[]).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      timeframe === tf
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            <PriceChart
              data={chartSeries}
              showBenchmark
              primaryLabel="Your Portfolio"
              benchmarkLabel="S&P 500 Market"
              height={235}
            />
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Where Your Money Is</h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {summary.sectorBreakdown.length} categories
              </span>
            </div>
            <AllocationBar segments={summary.sectorBreakdown} />
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Wealth Advisor Checkup</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Plain-English guidance based on your current holdings
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
              {summary.diversificationStatus}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
            <div>
              <div className="text-slate-500">Portfolio Style</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">
                {summary.riskProfileLabel}
              </div>
              <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
                Volatility {summary.weightedBeta.toFixed(2)}x market
              </div>
            </div>
            <div>
              <div className="text-slate-500">Est. Annual Dividends</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatCurrency(summary.estimatedAnnualDividends)} / yr
              </div>
              <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
                ~{formatCurrency(summary.estimatedAnnualDividends / 12)} / mo passive
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-200 flex-1">
            {insights.map((insight) => (
              <div key={insight.id} className="py-4 first:pt-4 last:pb-0">
                <div className="flex items-start gap-2.5">
                  {insight.severity === 'positive' ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  ) : insight.severity === 'caution' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Wallet className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-500">
                      {insight.category}
                      <span aria-hidden="true"> · </span>
                      <span>
                        {insight.severity === 'positive'
                          ? 'On track'
                          : insight.severity === 'caution'
                            ? 'Worth reviewing'
                            : 'Opportunity'}
                      </span>
                    </div>
                    <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                      {insight.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {insight.explanation}
                    </p>
                    {insight.suggestedAction && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenTrade(
                            insight.suggestedAction!.ticker,
                            insight.suggestedAction!.side,
                            insight.suggestedAction!.dollarAmount
                          )
                        }
                        className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>{insight.suggestedAction.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Holdings Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Your Investments</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any holding to open its live chart &amp; quick day-trade controls
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenTrade(undefined, 'BUY', 500, 'SCHEDULED')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Schedule Trade
            </button>
            <button
              type="button"
              onClick={() => onOpenTrade()}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              New Trade
            </button>
          </div>
        </div>

        {summary.valuations.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">You don&apos;t own any stocks or ETFs yet</p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              You have {formatCurrency(summary.cashValue)} in cash ready to invest or spend. Explore 108+ stocks and ETFs to build your portfolio.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenTrade('VTI', 'BUY', Math.min(5000, Math.floor(summary.cashValue)))}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap shrink-0"
              >
                Buy Starter ETF (VTI)
              </button>
              <button
                type="button"
                onClick={() => onNavigateMarkets()}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Browse Markets
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Asset</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Today</th>
                  <th className="py-3 px-4 text-right">Shares</th>
                  <th className="py-3 px-4 text-right">Market Value</th>
                  <th className="py-3 px-4 text-right">Total Gain / Loss</th>
                  <th className="py-3 px-4 text-right">Weight</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {summary.valuations.map((row) => (
                  <tr key={row.ticker} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6">
                      <button
                        type="button"
                        onClick={() => onNavigateMarkets(row.ticker)}
                        className="text-left group"
                      >
                        <div className="font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {row.ticker}
                          <span className="ml-2 font-normal text-slate-600">{row.asset.name}</span>
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {row.asset.sector}
                          <span aria-hidden="true"> · </span>
                          Avg cost {formatCurrency(row.averageCost)}
                        </div>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.asset.price)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                        row.dayChangePercent >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatPercent(row.dayChangePercent)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {formatShares(row.shares)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.marketValue)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                        row.totalReturn >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      <div>{formatSignedCurrency(row.totalReturn)}</div>
                      <div className="text-xs">{formatPercent(row.totalReturnPercent)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {row.portfolioWeight.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenTrade(row.ticker, 'BUY', 500)}
                          className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Buy
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTrade(row.ticker, 'SELL', Math.round(row.marketValue * 0.25))}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Sell
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
