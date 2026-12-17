import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  Play,
  Pause,
  FastForward,
  Plus,
  Zap,
  Clock,
  ArrowUpDown,
  HelpCircle,
} from 'lucide-react';
import { ANALYST_CATALYSTS } from '../data/storeItems';
import {
  AssetSector,
  OrderSide,
  OrderType,
  PortfolioSummary,
  StockAsset,
  Timeframe,
} from '../types/wealth';
import {
  formatCurrency,
  formatPercent,
  formatShares,
  formatSignedCurrency,
} from '../utils/advisorEngine';
import { PriceChart, Sparkline } from './PriceChart';

interface MarketsViewProps {
  assets: StockAsset[];
  watchlist: string[];
  purchasedItemIds: string[];
  summary: PortfolioSummary;
  selectedTicker: string;
  liveQuotes: boolean;
  turboSpeed: boolean;
  cashBalance: number;
  dayTradesCount: number;
  dayTradeRealizedPL: number;
  onSelectTicker: (ticker: string) => void;
  onToggleWatchlist: (ticker: string) => void;
  onToggleLiveQuotes: () => void;
  onToggleTurboSpeed: () => void;
  onAdvanceMarketDay: () => void;
  onOpenTrade: (
    ticker: string,
    side?: OrderSide,
    dollarAmount?: number,
    orderType?: OrderType
  ) => void;
  onInstantDayTrade: (ticker: string, side: OrderSide, dollarAmount: number) => void;
  onAddCustomTicker: (
    ticker: string,
    name: string,
    sector: AssetSector,
    startingPrice: number
  ) => void;
  onNavigateRewards: () => void;
}

type CategoryFilter = 'All' | 'Watchlist' | AssetSector;

const SECTORS: AssetSector[] = [
  'Broad ETFs',
  'Technology',
  'Communication',
  'Consumer',
  'Healthcare',
  'Financials',
  'Industrials',
  'Energy',
  'Real Estate',
  'Utilities',
];

const CATEGORIES: CategoryFilter[] = ['All', 'Watchlist', ...SECTORS];

export const MarketsView: React.FC<MarketsViewProps> = ({
  assets,
  watchlist,
  purchasedItemIds,
  summary,
  selectedTicker,
  liveQuotes,
  turboSpeed,
  cashBalance,
  dayTradesCount,
  dayTradeRealizedPL,
  onSelectTicker,
  onToggleWatchlist,
  onToggleLiveQuotes,
  onToggleTurboSpeed,
  onAdvanceMarketDay,
  onOpenTrade,
  onInstantDayTrade,
  onAddCustomTicker,
  onNavigateRewards,
}) => {
  const hasAnalystBriefs = purchasedItemIds.includes('upgrade-analyst-briefs');
  const hasTurboTicks = purchasedItemIds.includes('upgrade-turbo-ticks');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [visibleLimit, setVisibleLimit] = useState<number>(25);
  const [sortBy, setSortBy] = useState<'default' | 'name' | 'price' | 'change'>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [showMetricsGuide, setShowMetricsGuide] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [customTicker, setCustomTicker] = useState('');
  const [customName, setCustomName] = useState('');
  const [customSector, setCustomSector] = useState<AssetSector>('Technology');
  const [customPrice, setCustomPrice] = useState('45.00');

  const handleToggleSort = (column: 'name' | 'price' | 'change') => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(column);
      setSortDir(column === 'name' ? 'asc' : 'desc');
    }
  };

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = assets.filter((a) => {
      const matchesCategory =
        category === 'All'
          ? true
          : category === 'Watchlist'
            ? watchlist.includes(a.ticker)
            : a.sector === category;
      const matchesSearch =
        !q ||
        a.ticker.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.plainSummary.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'default') return list;
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.ticker.localeCompare(b.ticker) * mult;
      if (sortBy === 'price') return (a.price - b.price) * mult;
      const pctA = a.previousClose > 0 ? (a.price - a.previousClose) / a.previousClose : 0;
      const pctB = b.previousClose > 0 ? (b.price - b.previousClose) / b.previousClose : 0;
      return (pctA - pctB) * mult;
    });
  }, [assets, category, search, watchlist, sortBy, sortDir]);

  const displayedAssets = useMemo(
    () => filteredAssets.slice(0, visibleLimit),
    [filteredAssets, visibleLimit]
  );

  const selectedAsset = useMemo(
    () => assets.find((a) => a.ticker === selectedTicker) ?? assets[0],
    [assets, selectedTicker]
  );

  const ownedPosition = useMemo(
    () => summary.valuations.find((v) => v.ticker === selectedAsset?.ticker),
    [summary.valuations, selectedAsset?.ticker]
  );

  const selectedDayChangePct =
    selectedAsset && selectedAsset.previousClose > 0
      ? ((selectedAsset.price - selectedAsset.previousClose) / selectedAsset.previousClose) * 100
      : 0;

  const handleCreateCustomTicker = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTicker.trim().toUpperCase().replace(/[^A-Z0-9.]/g, '');
    if (!cleaned) return;
    onAddCustomTicker(
      cleaned,
      customName.trim() || `${cleaned} Inc.`,
      customSector,
      Math.max(1, Number(customPrice) || 50)
    );
    setSearch('');
    setCategory('All');
    setCustomTicker('');
    setCustomName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Market Controls & Day Trade Summary Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleLimit(25);
              }}
              placeholder={`Search ${assets.length} stocks & ETFs (e.g. AAPL, SPY, TSLA)...`}
              aria-label="Search stocks and ETFs"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-xs font-mono tabular-nums text-slate-600 pr-2 border-r border-slate-200 hidden sm:block">
              <span>Day Trades: {dayTradesCount}</span>
              <span aria-hidden="true"> · </span>
              <span className={dayTradeRealizedPL >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                Session P&amp;L {formatSignedCurrency(dayTradeRealizedPL)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Any Ticker</span>
            </button>

            <button
              type="button"
              onClick={onToggleLiveQuotes}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                liveQuotes
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {liveQuotes ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{liveQuotes ? 'Live Quotes: On' : 'Live Quotes: Paused'}</span>
            </button>

            {hasTurboTicks && (
              <button
                type="button"
                onClick={onToggleTurboSpeed}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  turboSpeed
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{turboSpeed ? 'Turbo 1.2s: On' : 'Turbo 1.2s: Off'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onAdvanceMarketDay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+1 Day</span>
            </button>
          </div>
        </div>

        {/* Inline Add Any Ticker Form */}
        {showAddForm && (
          <form
            onSubmit={handleCreateCustomTicker}
            className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label htmlFor="custom-ticker" className="block text-xs font-medium text-slate-600 mb-1">
                Ticker Symbol
              </label>
              <input
                id="custom-ticker"
                type="text"
                maxLength={8}
                required
                value={customTicker}
                onChange={(e) => setCustomTicker(e.target.value.toUpperCase())}
                placeholder="e.g. GME or RIVN"
                className="w-full h-9 px-3 font-mono text-xs uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="custom-name" className="block text-xs font-medium text-slate-600 mb-1">
                Company Name
              </label>
              <input
                id="custom-name"
                type="text"
                maxLength={50}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Optional name"
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="custom-sector" className="block text-xs font-medium text-slate-600 mb-1">
                Sector
              </label>
              <select
                id="custom-sector"
                value={customSector}
                onChange={(e) => setCustomSector(e.target.value as AssetSector)}
                className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="custom-price" className="block text-xs font-medium text-slate-600 mb-1">
                Starting Price ($)
              </label>
              <input
                id="custom-price"
                type="number"
                step="0.01"
                min="1"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="w-full h-9 px-3 font-mono text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-9 px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Track &amp; Trade
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="h-9 px-2.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setVisibleLimit(25);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              {cat}
              {cat === 'Watchlist' ? ` (${watchlist.length})` : ''}
            </button>
          ))}
        </div>
      </section>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Market List */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Market Explorer ({filteredAssets.length} stocks)
            </h2>
            <span className="text-xs text-slate-500">Click any stock to day trade or inspect</span>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">
                No match for &ldquo;{search || category}&rdquo;
              </p>
              <p className="text-xs text-slate-500">
                You can add any ticker symbol to StockSim in one click.
              </p>
              <div className="flex items-center justify-center gap-2">
                {search.trim().length > 0 && search.trim().length <= 8 && (
                  <button
                    type="button"
                    onClick={() => {
                      const clean = search.trim().toUpperCase().replace(/[^A-Z0-9.]/g, '');
                      if (clean) {
                        onAddCustomTicker(clean, `${clean} Corp.`, 'Technology', 50);
                        setSearch('');
                        setCategory('All');
                      }
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap shrink-0"
                  >
                    + Track &ldquo;{search.trim().toUpperCase()}&rdquo; Now
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCategory('All');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
                >
                  Show All Stocks
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-2.5 pl-4 pr-2 w-8">
                        <span className="sr-only">Watchlist</span>
                      </th>
                      <th className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('name')}
                          className="inline-flex items-center gap-1 hover:text-slate-900"
                        >
                          <span>Company / Fund</span>
                          <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="py-2.5 px-3 text-right">1M Trend</th>
                      <th className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('price')}
                          className="inline-flex items-center gap-1 hover:text-slate-900"
                        >
                          <span>Price</span>
                          <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('change')}
                          className="inline-flex items-center gap-1 hover:text-slate-900"
                        >
                          <span>Today</span>
                          <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {displayedAssets.map((asset) => {
                      const dayPct =
                        asset.previousClose > 0
                          ? ((asset.price - asset.previousClose) / asset.previousClose) * 100
                          : 0;
                      const isSelected = asset.ticker === selectedAsset?.ticker;
                      const isWatched = watchlist.includes(asset.ticker);
                      const monthSeries = asset.history['1M'];
                      const monthUp =
                        monthSeries.length > 1 &&
                        monthSeries[monthSeries.length - 1].price >= monthSeries[0].price;

                      return (
                        <tr
                          key={asset.ticker}
                          onClick={() => onSelectTicker(asset.ticker)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 pl-4 pr-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleWatchlist(asset.ticker);
                              }}
                              aria-label={
                                isWatched
                                  ? `Remove ${asset.ticker} from watchlist`
                                  : `Add ${asset.ticker} to watchlist`
                              }
                              className="p-1 text-slate-400 hover:text-amber-500 transition-colors"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  isWatched ? 'fill-amber-400 text-amber-500' : ''
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900">
                              {asset.ticker}
                              <span className="ml-2 font-normal text-slate-700">{asset.name}</span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {asset.sector}
                              <span aria-hidden="true"> · </span>
                              <span>{asset.riskLevel} risk</span>
                              {asset.dividendYield > 0 && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-mono tabular-nums">
                                    {asset.dividendYield.toFixed(1)}% div
                                  </span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-block">
                              <Sparkline data={monthSeries} positive={monthUp} />
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                            {formatCurrency(asset.price)}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                              dayPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {formatPercent(dayPct)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredAssets.length > visibleLimit && (
                <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-mono tabular-nums">
                    Showing {displayedAssets.length} of {filteredAssets.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 35)}
                    className="px-3.5 py-1.5 font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Load More Stocks
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Plain-English Detail + 1-Click Day Trading Desk */}
        {selectedAsset && (
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs text-slate-500">
                  {selectedAsset.assetClass}
                  <span aria-hidden="true"> · </span>
                  {selectedAsset.sector}
                  <span aria-hidden="true"> · </span>
                  {selectedAsset.marketCapLabel}
                </div>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedAsset.ticker} — {selectedAsset.name}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenTrade(selectedAsset.ticker, 'BUY', 500, 'SCHEDULED')}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Schedule</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTrade(selectedAsset.ticker, 'BUY', 500, 'MARKET')}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Full Ticket
                </button>
              </div>
            </div>

            {/* 1-Click Day Trading Desk */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <Zap className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Quick Day Trade (Instant Market Order)</span>
                </span>
                <span className="font-mono text-slate-500 tabular-nums">
                  Cash {formatCurrency(cashBalance, 0)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {[250, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={cashBalance < amt}
                    onClick={() => onInstantDayTrade(selectedAsset.ticker, 'BUY', amt)}
                    className="px-3 py-1.5 text-xs font-mono font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Buy ${amt.toLocaleString()}
                  </button>
                ))}
                {ownedPosition && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onInstantDayTrade(
                          selectedAsset.ticker,
                          'SELL',
                          Number((ownedPosition.marketValue * 0.5).toFixed(2))
                        )
                      }
                      className="px-3 py-1.5 text-xs font-mono font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      Sell 50%
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onInstantDayTrade(
                          selectedAsset.ticker,
                          'SELL',
                          ownedPosition.marketValue
                        )
                      }
                      className="px-3 py-1.5 text-xs font-mono font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      Close All
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Chart + Timeframe */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500">Price History</span>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  {(['1D', '1W', '1M', '1Y'] as Timeframe[]).map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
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
              <PriceChart data={selectedAsset.history[timeframe]} height={180} />
            </div>

            {/* Key Numbers in Plain Language */}
            <div className="py-3 border-t border-b border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Key Stock Metrics</span>
                <button
                  type="button"
                  onClick={() => setShowMetricsGuide((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                >
                  <HelpCircle className="w-3 h-3" aria-hidden="true" />
                  <span>{showMetricsGuide ? 'Hide guide' : 'What do these mean?'}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">Price Swings</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {selectedAsset.riskLevel} ({selectedAsset.beta.toFixed(2)}x)
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Annual Dividend</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedAsset.dividendYield > 0
                      ? `${selectedAsset.dividendYield.toFixed(2)}%`
                      : 'Reinvested (0%)'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Price / Profit</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedAsset.peRatio ? `${selectedAsset.peRatio.toFixed(1)}x` : 'N/A'}
                  </div>
                </div>
              </div>
              {showMetricsGuide && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-slate-600 space-y-1">
                  <p>
                    <strong className="text-slate-800">Price Swings (Beta):</strong> How bumpy the ride is vs. the S&amp;P 500 (1.0x = average, 1.5x+ = big daily moves).
                  </p>
                  <p>
                    <strong className="text-slate-800">Annual Dividend:</strong> Automatic cash payout paid each year you hold shares (even while offline).
                  </p>
                  <p>
                    <strong className="text-slate-800">Price / Profit (P/E):</strong> How many dollars investors pay per $1 of annual company profit.
                  </p>
                </div>
              )}
            </div>

            {/* Plain-English Explanations */}
            <div className="space-y-3.5 text-xs leading-relaxed">
              <div>
                <h3 className="font-semibold text-slate-900 text-sm">What They Do</h3>
                <p className="mt-1 text-slate-600">{selectedAsset.plainSummary}</p>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 text-sm">
                  Why It Moved {selectedDayChangePct >= 0 ? 'Up' : 'Down'} Today
                </h3>
                <p className="mt-1 text-slate-600">
                  {selectedDayChangePct >= 0
                    ? selectedAsset.moveReasonUp
                    : selectedAsset.moveReasonDown}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h3 className="font-semibold text-slate-900 text-sm">Your Position</h3>
                {ownedPosition ? (
                  <p className="mt-1 font-mono text-slate-800 tabular-nums">
                    {formatShares(ownedPosition.shares)} shares ·{' '}
                    {formatCurrency(ownedPosition.marketValue)} (
                    {ownedPosition.portfolioWeight.toFixed(1)}% of account)
                  </p>
                ) : (
                  <p className="mt-1 text-slate-500">
                    You do not own {selectedAsset.ticker} yet.
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h3 className="font-semibold text-slate-900 text-sm">Analyst Catalyst Watch</h3>
                {hasAnalystBriefs ? (
                  <p className="mt-1 text-slate-700">
                    {ANALYST_CATALYSTS[selectedAsset.ticker] ||
                      'Monitor upcoming quarterly earnings and broader sector demand trends.'}
                  </p>
                ) : (
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <span className="text-slate-500">
                      Unlock Analyst Catalyst Briefings in Shop &amp; Garage ($1,200) to reveal forward catalysts.
                    </span>
                    <button
                      type="button"
                      onClick={onNavigateRewards}
                      className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                    >
                      Open Shop
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
