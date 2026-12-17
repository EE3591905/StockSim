import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, ArrowRightLeft, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { Holding, OrderSide, OrderType, StockAsset } from '../types/wealth';
import { formatCurrency, formatPercent, formatShares } from '../utils/advisorEngine';

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: StockAsset[];
  holdings: Holding[];
  cashBalance: number;
  totalNetWorth: number;
  initialTicker?: string;
  initialSide?: OrderSide;
  initialDollarAmount?: number;
  initialOrderType?: OrderType;
  onSubmitTrade: (params: {
    ticker: string;
    side: OrderSide;
    orderType: OrderType;
    shares: number;
    limitPrice?: number;
    scheduledAt?: string;
    scheduledLabel?: string;
  }) => void;
}

const SCHEDULE_PRESETS = [
  { label: 'In 30 sec', seconds: 30 },
  { label: 'In 1 min', seconds: 60 },
  { label: 'In 2 min', seconds: 120 },
  { label: 'In 4 min (News)', seconds: 240 },
] as const;

export const TradeModal: React.FC<TradeModalProps> = ({
  isOpen,
  onClose,
  assets,
  holdings,
  cashBalance,
  totalNetWorth,
  initialTicker,
  initialSide = 'BUY',
  initialDollarAmount,
  initialOrderType = 'MARKET',
  onSubmitTrade,
}) => {
  const [ticker, setTicker] = useState(initialTicker || assets[0]?.ticker || 'VTI');
  const [tickerFilter, setTickerFilter] = useState('');
  const [side, setSide] = useState<OrderSide>(initialSide);
  const [orderType, setOrderType] = useState<OrderType>(initialOrderType);
  const [inputMode, setInputMode] = useState<'DOLLARS' | 'SHARES'>('DOLLARS');
  const [amountInput, setAmountInput] = useState<string>(
    initialDollarAmount ? String(initialDollarAmount) : '500'
  );
  const [limitPriceInput, setLimitPriceInput] = useState<string>('');
  const [scheduleSeconds, setScheduleSeconds] = useState<number>(60);
  const [customMinutes, setCustomMinutes] = useState<string>('1');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const wasOpenRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Only initialize form state on modal open transition — never on live price ticks!
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      const targetTicker = initialTicker || assets[0]?.ticker || 'VTI';
      setTicker(targetTicker);
      setTickerFilter('');
      setSide(initialSide);
      setOrderType(initialOrderType);
      setInputMode('DOLLARS');
      setAmountInput(initialDollarAmount ? String(initialDollarAmount) : '500');
      const found = assets.find((a) => a.ticker === targetTicker);
      setLimitPriceInput(found ? found.price.toFixed(2) : '');
      setScheduleSeconds(60);
      setCustomMinutes('1');
      setErrorMsg(null);
      setSuccessMsg(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialTicker, initialSide, initialDollarAmount, initialOrderType, assets]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const filteredDropdownAssets = useMemo(() => {
    const q = tickerFilter.trim().toLowerCase();
    if (!q) return assets;
    const matches = assets.filter(
      (a) =>
        a.ticker.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.sector.toLowerCase().includes(q)
    );
    // Keep currently selected asset visible if list isn't empty or return matches
    return matches.length > 0 ? matches : assets;
  }, [assets, tickerFilter]);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.ticker === ticker) ?? assets[0],
    [assets, ticker]
  );

  const currentHolding = useMemo(
    () => holdings.find((h) => h.ticker === ticker),
    [holdings, ticker]
  );

  const sharesOwned = currentHolding?.shares ?? 0;

  useEffect(() => {
    if (selectedAsset) {
      setLimitPriceInput(selectedAsset.price.toFixed(2));
    }
  }, [selectedAsset?.ticker]);

  if (!isOpen || !selectedAsset) return null;

  const executionPrice =
    orderType === 'LIMIT' && Number(limitPriceInput) > 0
      ? Number(limitPriceInput)
      : selectedAsset.price;

  const parsedAmount = Math.max(0, Number(amountInput) || 0);
  const calculatedShares =
    inputMode === 'DOLLARS'
      ? executionPrice > 0
        ? parsedAmount / executionPrice
        : 0
      : parsedAmount;

  const estimatedTotal =
    inputMode === 'DOLLARS' ? parsedAmount : parsedAmount * executionPrice;

  const maxBuyDollars = cashBalance;
  const maxSellDollars = sharesOwned * executionPrice;

  const currentPositionValue = sharesOwned * selectedAsset.price;
  const projectedPositionValue =
    side === 'BUY'
      ? currentPositionValue + estimatedTotal
      : Math.max(0, currentPositionValue - estimatedTotal);
  const projectedWeight =
    totalNetWorth > 0 ? (projectedPositionValue / totalNetWorth) * 100 : 0;

  const remainingCash =
    side === 'BUY' ? cashBalance - estimatedTotal : cashBalance + estimatedTotal;

  const dayChangePct =
    selectedAsset.previousClose > 0
      ? ((selectedAsset.price - selectedAsset.previousClose) / selectedAsset.previousClose) * 100
      : 0;

  const handleQuickAmount = (val: number) => {
    setErrorMsg(null);
    if (inputMode === 'DOLLARS') {
      setAmountInput(val.toFixed(2).replace(/\.00$/, ''));
    } else {
      const shareCount = executionPrice > 0 ? val / executionPrice : 0;
      setAmountInput(shareCount.toFixed(4).replace(/\.?0+$/, ''));
    }
  };

  const handleFilterChange = (value: string) => {
    setTickerFilter(value);
    const q = value.trim().toLowerCase();
    if (!q) return;
    const exactMatch = assets.find((a) => a.ticker.toLowerCase() === q);
    if (exactMatch) {
      setTicker(exactMatch.ticker);
      return;
    }
    const matches = assets.filter(
      (a) => a.ticker.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
    );
    if (matches.length > 0 && !matches.some((m) => m.ticker === ticker)) {
      setTicker(matches[0].ticker);
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (successMsg) return;
    setErrorMsg(null);

    if (parsedAmount <= 0 || calculatedShares <= 0.00001) {
      setErrorMsg('Enter an amount greater than zero to place this order.');
      return;
    }

    if (orderType === 'LIMIT') {
      const lp = Number(limitPriceInput);
      if (!lp || lp <= 0) {
        setErrorMsg('Enter a valid target limit price.');
        return;
      }
    }

    if (side === 'BUY' && estimatedTotal > cashBalance + 0.01) {
      setErrorMsg(
        `Insufficient cash. You have ${formatCurrency(cashBalance)} available.`
      );
      return;
    }

    if (side === 'SELL' && calculatedShares > sharesOwned + 0.0001) {
      setErrorMsg(
        `You currently own ${formatShares(sharesOwned)} shares of ${selectedAsset.ticker}.`
      );
      return;
    }

    let scheduledAt: string | undefined;
    let scheduledLabel: string | undefined;
    if (orderType === 'SCHEDULED') {
      const delaySec = Math.max(10, scheduleSeconds);
      const targetDate = new Date(Date.now() + delaySec * 1000);
      scheduledAt = targetDate.toISOString();
      scheduledLabel = targetDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      });
    }

    onSubmitTrade({
      ticker: selectedAsset.ticker,
      side,
      orderType,
      shares: Number(calculatedShares.toFixed(6)),
      limitPrice: orderType === 'LIMIT' ? Number(limitPriceInput) : undefined,
      scheduledAt,
      scheduledLabel,
    });

    const actionWord =
      orderType === 'MARKET'
        ? `${side === 'BUY' ? 'Bought' : 'Sold'} ${formatShares(calculatedShares)} shares of ${selectedAsset.ticker}`
        : orderType === 'LIMIT'
          ? `Placed limit ${side.toLowerCase()} order for ${selectedAsset.ticker}`
          : `Scheduled ${side.toLowerCase()} of ${selectedAsset.ticker} for ${scheduledLabel}`;

    setSuccessMsg(actionWord);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, 850);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trade-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <h2 id="trade-modal-title" className="text-base font-semibold text-slate-900">
              Trade &amp; Schedule Orders
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close trade ticket"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-5">
          {/* Asset search + selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label
                htmlFor="trade-ticker-search"
                className="block text-xs font-medium text-slate-600"
              >
                Stock or ETF ({assets.length} available)
              </label>
              <input
                id="trade-ticker-search"
                type="search"
                value={tickerFilter}
                onChange={(e) => handleFilterChange(e.target.value)}
                placeholder="Quick find (e.g. AAPL, Apple, TSLA)..."
                className="w-full h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <select
                id="trade-ticker-select"
                aria-label="Select stock or ETF"
                value={selectedAsset.ticker}
                onChange={(e) => {
                  setTicker(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full h-10 px-3 text-sm font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {filteredDropdownAssets.map((a) => (
                  <option key={a.ticker} value={a.ticker}>
                    {a.ticker} — {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:items-end justify-center py-1">
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {formatCurrency(selectedAsset.price)}
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                <span className={dayChangePct >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                  {formatPercent(dayChangePct)} today
                </span>
                <span aria-hidden="true"> · </span>
                <span>{selectedAsset.riskLevel} risk</span>
              </div>
            </div>
          </div>

          {/* Buy / Sell */}
          <div className="flex p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setSide('BUY');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                side === 'BUY'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buy {selectedAsset.ticker}
            </button>
            <button
              type="button"
              onClick={() => {
                setSide('SELL');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                side === 'SELL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sell {selectedAsset.ticker}
            </button>
          </div>

          {/* 3 Execution Types: Market / Limit / Scheduled */}
          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Execution Timing
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'MARKET', label: 'Instant (Market)' },
                  { id: 'LIMIT', label: 'Target Price' },
                  { id: 'SCHEDULED', label: 'Schedule Time' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOrderType(opt.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    orderType === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dollars vs Shares input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="trade-amount-input"
                className="text-xs font-medium text-slate-600"
              >
                {inputMode === 'DOLLARS' ? 'Amount (USD)' : 'Number of Shares'}
              </label>
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    if (inputMode !== 'DOLLARS') {
                      setInputMode('DOLLARS');
                      setAmountInput(estimatedTotal > 0 ? estimatedTotal.toFixed(2) : '500');
                    }
                  }}
                  className={`px-2 py-1 rounded font-medium whitespace-nowrap shrink-0 ${
                    inputMode === 'DOLLARS'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Trade in $
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (inputMode !== 'SHARES') {
                      setInputMode('SHARES');
                      setAmountInput(calculatedShares > 0 ? calculatedShares.toFixed(4) : '1');
                    }
                  }}
                  className={`px-2 py-1 rounded font-medium whitespace-nowrap shrink-0 ${
                    inputMode === 'SHARES'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Trade in Shares
                </button>
              </div>
            </div>

            <div className="relative">
              {inputMode === 'DOLLARS' && (
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                  $
                </span>
              )}
              <input
                id="trade-amount-input"
                type="number"
                step="any"
                min="0"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setErrorMsg(null);
                }}
                className={`w-full h-11 pr-4 font-mono text-base font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums ${
                  inputMode === 'DOLLARS' ? 'pl-7' : 'pl-3.5'
                }`}
                placeholder="0.00"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {side === 'BUY' ? (
                <>
                  {[100, 500, 1000, 2500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleQuickAmount(amt)}
                      className="px-3 py-1.5 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      ${amt.toLocaleString()}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleQuickAmount(Math.floor(maxBuyDollars * 100) / 100)}
                    className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Max Cash ({formatCurrency(cashBalance, 0)})
                  </button>
                </>
              ) : (
                <>
                  {[0.25, 0.5].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleQuickAmount(maxSellDollars * pct)}
                      className="px-3 py-1.5 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {pct * 100}% ({formatShares(sharesOwned * pct)} sh)
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleQuickAmount(maxSellDollars)}
                    className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Sell All ({formatShares(sharesOwned)} sh)
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Target Price for Limit Order */}
          {orderType === 'LIMIT' && (
            <div>
              <label
                htmlFor="limit-price-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                {side === 'BUY'
                  ? 'Buy automatically when price drops to or below (USD)'
                  : 'Sell automatically when price rises to or above (USD)'}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                  $
                </span>
                <input
                  id="limit-price-input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={limitPriceInput}
                  onChange={(e) => setLimitPriceInput(e.target.value)}
                  className="w-full h-10 pl-7 pr-4 font-mono text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
                />
              </div>
            </div>
          )}

          {/* Schedule Time Picker */}
          {orderType === 'SCHEDULED' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <Clock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Execute automatically at live market price after:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SCHEDULE_PRESETS.map((preset) => (
                  <button
                    key={preset.seconds}
                    type="button"
                    onClick={() => {
                      setScheduleSeconds(preset.seconds);
                      setCustomMinutes((preset.seconds / 60).toFixed(1).replace(/\.0$/, ''));
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      scheduleSeconds === preset.seconds
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <label htmlFor="custom-delay-min">Or custom minutes:</label>
                <input
                  id="custom-delay-min"
                  type="number"
                  step="0.5"
                  min="0.2"
                  max="60"
                  value={customMinutes}
                  onChange={(e) => {
                    setCustomMinutes(e.target.value);
                    const mins = Number(e.target.value);
                    if (mins > 0) setScheduleSeconds(Math.round(mins * 60));
                  }}
                  className="w-20 h-8 px-2 font-mono text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
                />
                <span>min</span>
              </div>
            </div>
          )}

          {/* Plain-English Order Summary */}
          <div className="border-t border-b border-slate-200 py-3.5 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Estimated shares</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {formatShares(calculatedShares)} shares
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Commission fee</span>
              <span className="font-mono text-emerald-700 tabular-nums">$0.00</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">
                {side === 'BUY' ? 'Cash remaining after trade' : 'Cash after sale'}
              </span>
              <span
                className={`font-mono font-medium tabular-nums ${
                  remainingCash < 0 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {formatCurrency(remainingCash)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <span>Portfolio share after trade</span>
              <span className="font-mono tabular-nums">
                {selectedAsset.ticker} will be {projectedWeight.toFixed(1)}% of your account
              </span>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(successMsg)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {orderType === 'MARKET'
                ? `${side === 'BUY' ? 'Buy' : 'Sell'} ${formatCurrency(estimatedTotal)}`
                : orderType === 'LIMIT'
                  ? `Place Limit ${side === 'BUY' ? 'Buy' : 'Sell'}`
                  : `Schedule ${side === 'BUY' ? 'Buy' : 'Sell'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
