import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  LineChart,
  Compass,
  ReceiptText,
  ShoppingBag,
  Briefcase,
  MapPin,
  Trophy,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  buildCustomStockAsset,
  INITIAL_MARKET_ASSETS,
  INITIAL_PORTFOLIO_STATE,
} from './data/marketData';
import { MARKET_EVENTS, STORE_ITEMS } from './data/storeItems';
import { computeBusinessEconomics } from './data/businessData';
import {
  AWARD_CATALOG,
  DEFAULT_REGION_ID,
  LEADERBOARD_RIVALS,
  getMapRegion,
} from './data/mapRegions';
import {
  AssetSector,
  BusinessBlueprint,
  BusinessStrategy,
  MapRegionId,
  MarketEvent,
  OrderSide,
  OrderType,
  OwnedBusiness,
  PortfolioState,
  StockAsset,
  StoreItem,
  TradeOrder,
  WealthGoal,
} from './types/wealth';
import {
  computePortfolioSummary,
  formatCurrency,
  formatShares,
  formatSignedCurrency,
  formatSimTimeline,
  generateAdvisorInsights,
} from './utils/advisorEngine';
import { OverviewView } from './components/OverviewView';
import { MarketsView } from './components/MarketsView';
import { AdvisorView } from './components/AdvisorView';
import { ActivityView } from './components/ActivityView';
import { RewardsShopView } from './components/RewardsShopView';
import { BusinessesView } from './components/BusinessesView';
import { WorldMapView } from './components/WorldMapView';
import { LeaderboardView } from './components/LeaderboardView';
import { TradeModal } from './components/TradeModal';
import { CashModal } from './components/CashModal';

type NavTab =
  | 'overview'
  | 'markets'
  | 'advisor'
  | 'rewards'
  | 'businesses'
  | 'map'
  | 'leaderboard'
  | 'activity';

const STORAGE_KEY = 'stocksim_state_v1';
const LEGACY_STORAGE_KEY = 'meridian_wealth_state_v1';
const MARKET_SNAPSHOT_KEY = 'stocksim_market_snapshot_v1';
const LAST_ACTIVE_KEY = 'stocksim_last_active_v1';
const NEWS_INTERVAL_SECONDS = 240; // 4 minutes

function formatAwayDuration(ms: number): string {
  const totalSec = Math.max(1, Math.floor(ms / 1000));
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

function loadSavedState(): PortfolioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return INITIAL_PORTFOLIO_STATE;
    const parsed = JSON.parse(raw) as Partial<PortfolioState>;
    if (
      typeof parsed.cash === 'number' &&
      Array.isArray(parsed.holdings) &&
      Array.isArray(parsed.orders)
    ) {
      return {
        ...INITIAL_PORTFOLIO_STATE,
        ...parsed,
        purchasedItemIds: Array.isArray(parsed.purchasedItemIds) ? parsed.purchasedItemIds : [],
        storePurchases: Array.isArray(parsed.storePurchases) ? parsed.storePurchases : [],
        totalDividendsEarned:
          typeof parsed.totalDividendsEarned === 'number' ? parsed.totalDividendsEarned : 0,
        activeEvent: parsed.activeEvent ?? null,
        privateClientTheme: Boolean(parsed.privateClientTheme),
        customTickers: Array.isArray(parsed.customTickers) ? parsed.customTickers : [],
        dayTradeRealizedPL:
          typeof parsed.dayTradeRealizedPL === 'number' ? parsed.dayTradeRealizedPL : 0,
        dayTradesCount:
          typeof parsed.dayTradesCount === 'number' ? parsed.dayTradesCount : 0,
        businesses: Array.isArray(parsed.businesses)
          ? parsed.businesses.map((b) => ({
              ...b,
              reputation: typeof b.reputation === 'number' ? b.reputation : 65,
              condition: typeof b.condition === 'number' ? b.condition : 92,
              daysActive: typeof b.daysActive === 'number' ? b.daysActive : 0,
              lastDayNet: typeof b.lastDayNet === 'number' ? b.lastDayNet : 0,
            }))
          : [],
        totalBusinessProfit:
          typeof parsed.totalBusinessProfit === 'number' ? parsed.totalBusinessProfit : 0,
        playerName:
          typeof parsed.playerName === 'string' && parsed.playerName.trim()
            ? parsed.playerName
            : 'You (Investor)',
        playerBio:
          typeof parsed.playerBio === 'string' && parsed.playerBio.trim()
            ? parsed.playerBio
            : INITIAL_PORTFOLIO_STATE.playerBio,
        homeRegionId: parsed.homeRegionId ?? DEFAULT_REGION_ID,
        earnedAwards: Array.isArray(parsed.earnedAwards) ? parsed.earnedAwards : [],
        lifeNumber: typeof parsed.lifeNumber === 'number' ? parsed.lifeNumber : 1,
        itemLocations:
          parsed.itemLocations && typeof parsed.itemLocations === 'object'
            ? parsed.itemLocations
            : {},
        lastActiveAt:
          typeof parsed.lastActiveAt === 'number' ? parsed.lastActiveAt : undefined,
      };
    }
    return INITIAL_PORTFOLIO_STATE;
  } catch {
    return INITIAL_PORTFOLIO_STATE;
  }
}

function buildInitialAssets(saved: PortfolioState): StockAsset[] {
  const existingTickers = new Set(INITIAL_MARKET_ASSETS.map((a) => a.ticker));
  const extras = (saved.customTickers ?? [])
    .filter((c) => !existingTickers.has(c.ticker))
    .map((c) => buildCustomStockAsset(c.ticker, c.name, c.sector, c.startingPrice));
  const combined = [...INITIAL_MARKET_ASSETS, ...extras];

  try {
    const rawSnap = localStorage.getItem(MARKET_SNAPSHOT_KEY);
    if (!rawSnap) return combined;
    const snap = JSON.parse(rawSnap) as Record<
      string,
      { price: number; previousClose: number }
    >;
    return combined.map((asset) => {
      const savedQuote = snap[asset.ticker];
      if (!savedQuote || typeof savedQuote.price !== 'number' || savedQuote.price <= 0) {
        return asset;
      }
      const nextDaySeries = [
        ...asset.history['1D'].slice(0, -1),
        { label: 'Now', price: savedQuote.price },
      ];
      return {
        ...asset,
        price: savedQuote.price,
        previousClose:
          typeof savedQuote.previousClose === 'number'
            ? savedQuote.previousClose
            : asset.previousClose,
        history: {
          ...asset.history,
          '1D': nextDaySeries,
        },
      };
    });
  } catch {
    return combined;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [portfolio, setPortfolio] = useState<PortfolioState>(loadSavedState);
  const [assets, setAssets] = useState<StockAsset[]>(() => buildInitialAssets(loadSavedState()));
  const [selectedTicker, setSelectedTicker] = useState<string>('VTI');
  const [liveQuotes, setLiveQuotes] = useState<boolean>(true);
  const [turboSpeed, setTurboSpeed] = useState<boolean>(false);
  const [secondsToNextNews, setSecondsToNextNews] = useState<number>(NEWS_INTERVAL_SECONDS);
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  const [tradeModal, setTradeModal] = useState<{
    isOpen: boolean;
    ticker?: string;
    side?: OrderSide;
    dollarAmount?: number;
    orderType?: OrderType;
  }>({ isOpen: false });

  const [cashModalOpen, setCashModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const now = Date.now();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...portfolio, lastActiveAt: now })
      );
      localStorage.setItem(LAST_ACTIVE_KEY, String(now));
    } catch {
      // Ignore storage quota errors
    }
  }, [portfolio]);

  useEffect(() => {
    try {
      const snap: Record<string, { price: number; previousClose: number }> = {};
      for (const a of assets) {
        snap[a.ticker] = { price: a.price, previousClose: a.previousClose };
      }
      localStorage.setItem(MARKET_SNAPSHOT_KEY, JSON.stringify(snap));
    } catch {
      // Ignore storage quota errors
    }
  }, [assets]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 5200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Execute pending Limit orders (target price) & Scheduled orders (target timestamp)
  useEffect(() => {
    const openOrders = portfolio.orders.filter((o) => o.status === 'OPEN');
    if (openOrders.length === 0) return;

    const checkPending = () => {
      const nowMs = Date.now();
      const priceMap = new Map(assets.map((a) => [a.ticker, a.price]));
      const filledLabels: string[] = [];

      setPortfolio((prev) => {
        let nextCash = prev.cash;
        let nextHoldings = [...prev.holdings];
        let nextDayPL = prev.dayTradeRealizedPL;
        let nextDayCount = prev.dayTradesCount;
        let changed = false;

        const nextOrders = prev.orders.map((order) => {
          if (order.status !== 'OPEN') return order;
          const currentPrice = priceMap.get(order.ticker);
          if (typeof currentPrice !== 'number') return order;

          let triggered = false;
          if (order.orderType === 'LIMIT') {
            const target = order.limitPrice ?? order.pricePerShare;
            triggered =
              (order.side === 'BUY' && currentPrice <= target) ||
              (order.side === 'SELL' && currentPrice >= target);
          } else if (order.orderType === 'SCHEDULED' && order.scheduledAt) {
            triggered = nowMs >= new Date(order.scheduledAt).getTime();
          }

          if (!triggered) return order;

          const totalValue = Number((order.shares * currentPrice).toFixed(2));
          if (order.side === 'BUY') {
            if (nextCash + 0.01 < totalValue) return order;
            nextCash = Number(Math.max(0, nextCash - totalValue).toFixed(2));
            const existingIdx = nextHoldings.findIndex((h) => h.ticker === order.ticker);
            if (existingIdx >= 0) {
              const existing = nextHoldings[existingIdx];
              const totalShares = existing.shares + order.shares;
              const weightedCost =
                (existing.shares * existing.averageCost + totalValue) / totalShares;
              nextHoldings[existingIdx] = {
                ticker: order.ticker,
                shares: Number(totalShares.toFixed(6)),
                averageCost: Number(weightedCost.toFixed(4)),
              };
            } else {
              nextHoldings.push({
                ticker: order.ticker,
                shares: order.shares,
                averageCost: currentPrice,
              });
            }
          } else {
            const existingIdx = nextHoldings.findIndex((h) => h.ticker === order.ticker);
            if (existingIdx < 0 || nextHoldings[existingIdx].shares < order.shares - 0.0001) {
              return order;
            }
            const existing = nextHoldings[existingIdx];
            const actualShares = Math.min(existing.shares, order.shares);
            const proceeds = Number((actualShares * currentPrice).toFixed(2));
            const costBasisSold = actualShares * existing.averageCost;
            nextDayPL = Number((nextDayPL + (proceeds - costBasisSold)).toFixed(2));
            nextDayCount += 1;

            const remainingShares = Number((existing.shares - actualShares).toFixed(6));
            nextCash = Number((nextCash + proceeds).toFixed(2));
            if (remainingShares <= 0.0001) {
              nextHoldings = nextHoldings.filter((h) => h.ticker !== order.ticker);
            } else {
              nextHoldings[existingIdx] = { ...existing, shares: remainingShares };
            }
          }

          changed = true;
          filledLabels.push(
            `${order.orderType === 'SCHEDULED' ? 'Scheduled' : 'Limit'} ${order.side} executed: ${formatShares(order.shares)} ${order.ticker} @ ${formatCurrency(currentPrice)}`
          );
          return {
            ...order,
            status: 'FILLED' as const,
            pricePerShare: currentPrice,
            totalAmount: totalValue,
          };
        });

        if (!changed) return prev;
        return {
          ...prev,
          cash: nextCash,
          holdings: nextHoldings,
          orders: nextOrders,
          dayTradeRealizedPL: nextDayPL,
          dayTradesCount: nextDayCount,
        };
      });

      if (filledLabels.length > 0) {
        showToast(filledLabels[0]);
      }
    };

    checkPending();
    const timer = setInterval(checkPending, 1500);
    return () => clearInterval(timer);
  }, [assets, portfolio.orders, showToast]);

  // Smooth simulated market ticks & multi-day simulation
  const stepMarketPrices = useCallback((daysCount: number, event?: MarketEvent) => {
    const isFullDay = daysCount >= 1;
    const steps = Math.max(1, daysCount);

    setAssets((prevAssets) =>
      prevAssets.map((asset) => {
        let runningPrice = asset.price;
        let prevClose = asset.previousClose;
        let nextMonthSeries = asset.history['1M'];

        for (let step = 0; step < steps; step++) {
          const vol = isFullDay ? asset.beta * 0.015 : asset.beta * 0.0022;
          const drift = isFullDay ? 0.00045 : 0;
          const eventBoost =
            step === 0 && event ? event.sectorImpacts[asset.sector] ?? event.defaultImpact : 0;
          const deltaPct = drift + eventBoost + (Math.random() - 0.49) * 2 * vol;
          prevClose = isFullDay ? runningPrice : prevClose;
          runningPrice = Number(Math.max(1, runningPrice * (1 + deltaPct)).toFixed(2));
          if (isFullDay) {
            nextMonthSeries = [
              ...nextMonthSeries.slice(1),
              { label: `D+${step + 1}`, price: runningPrice },
            ];
          }
        }

        const nextDaySeries = [
          ...asset.history['1D'].slice(1),
          { label: 'Now', price: runningPrice },
        ];
        const nextWeekSeries = asset.history['1W'].map((pt, i, arr) =>
          i === arr.length - 1 ? { ...pt, price: runningPrice } : pt
        );
        if (!isFullDay) {
          nextMonthSeries = asset.history['1M'].map((pt, i, arr) =>
            i === arr.length - 1 ? { ...pt, price: runningPrice } : pt
          );
        }
        const nextYearSeries = asset.history['1Y'].map((pt, i, arr) =>
          i === arr.length - 1 ? { ...pt, price: runningPrice } : pt
        );

        return {
          ...asset,
          previousClose: prevClose,
          price: runningPrice,
          history: {
            '1D': nextDaySeries,
            '1W': nextWeekSeries,
            '1M': nextMonthSeries,
            '1Y': nextYearSeries,
          },
        };
      })
    );
  }, []);

  useEffect(() => {
    if (!liveQuotes) return;
    const hasTurbo = portfolio.purchasedItemIds.includes('upgrade-turbo-ticks');
    const tickMs = hasTurbo && turboSpeed ? 1200 : 3800;
    const interval = setInterval(() => {
      stepMarketPrices(0);
    }, tickMs);
    return () => clearInterval(interval);
  }, [liveQuotes, turboSpeed, portfolio.purchasedItemIds, stepMarketPrices]);

  const pickRandomEvent = useCallback((excludeId?: string | null): MarketEvent => {
    const pool = MARKET_EVENTS.filter((e) => e.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)] ?? MARKET_EVENTS[0];
  }, []);

  // Random breaking news every 4 minutes (240 seconds)
  useEffect(() => {
    if (!liveQuotes) return;
    const tick = setInterval(() => {
      setSecondsToNextNews((prev) => {
        if (prev <= 1) {
          const evt = pickRandomEvent(portfolio.activeEvent?.id);
          stepMarketPrices(1, evt);
          setPortfolio((curr) => {
            let dayBizProfit = 0;
            const wearShield = curr.purchasedItemIds.includes('upgrade-auto-rebalance') ? 0.5 : 1;
            const nextBusinesses = (curr.businesses ?? []).map((biz) => {
              if (biz.isPaused) return biz;
              const econ = computeBusinessEconomics(biz, evt);
              const swing = 0.92 + Math.random() * 0.16;
              const netEarned = Number((econ.dailyNetProfit * swing).toFixed(2));
              const nextCond = Math.max(
                20,
                Number(((biz.condition ?? 100) - 0.6 * wearShield).toFixed(1))
              );
              const repDelta =
                (biz.condition ?? 100) >= 65
                  ? 0.6 + biz.marketingLevel * 0.15
                  : -0.5;
              const nextRep = Math.max(20, Math.min(100, Number(((biz.reputation ?? 55) + repDelta).toFixed(1))));
              dayBizProfit += netEarned;
              return {
                ...biz,
                totalRevenueEarned: Number((biz.totalRevenueEarned + econ.dailyRevenue * swing).toFixed(2)),
                totalNetProfitEarned: Number((biz.totalNetProfitEarned + netEarned).toFixed(2)),
                reputation: nextRep,
                condition: nextCond,
                daysActive: (biz.daysActive ?? 0) + 1,
                lastDayNet: netEarned,
              };
            });
            dayBizProfit = Number(dayBizProfit.toFixed(2));
            return {
              ...curr,
              cash: Number(Math.max(0, curr.cash + dayBizProfit).toFixed(2)),
              businesses: nextBusinesses,
              totalBusinessProfit: Number(((curr.totalBusinessProfit ?? 0) + dayBizProfit).toFixed(2)),
              marketDayOffset: curr.marketDayOffset + 1,
              activeEvent: evt,
            };
          });
          showToast(`Breaking News: ${evt.title}`);
          return NEWS_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [liveQuotes, pickRandomEvent, portfolio.activeEvent?.id, showToast, stepMarketPrices]);

  const handleSimulateDays = useCallback(
    (days: number, explicitEvent?: MarketEvent) => {
      const shouldFireRandom = days >= 5 || Math.random() < 0.6;
      const chosenEvent =
        explicitEvent ??
        (shouldFireRandom ? pickRandomEvent(portfolio.activeEvent?.id) : null);

      stepMarketPrices(days, chosenEvent ?? undefined);

      const assetMap = new Map(assets.map((a) => [a.ticker, a]));
      const hasBoost = portfolio.purchasedItemIds.includes('upgrade-dividend-boost');
      const hasCashYield = portfolio.purchasedItemIds.includes('upgrade-cash-yield');
      const hasWearShield = portfolio.purchasedItemIds.includes('upgrade-auto-rebalance');
      const multiplier = hasBoost ? 2 : 1;
      const wearMultiplier = hasWearShield ? 0.5 : 1;

      let dividendPayout = 0;
      for (const h of portfolio.holdings) {
        const asset = assetMap.get(h.ticker);
        if (!asset || asset.dividendYield <= 0) continue;
        const annualDiv = h.shares * asset.price * (asset.dividendYield / 100);
        dividendPayout += (annualDiv / 365) * days * multiplier;
      }
      dividendPayout = Number(dividendPayout.toFixed(2));

      const cashInterest = hasCashYield
        ? Number((((portfolio.cash * 0.05) / 365) * days).toFixed(2))
        : 0;

      const effectiveEvent = chosenEvent ?? portfolio.activeEvent;
      let businessNetPayout = 0;
      const updatedBusinesses = (portfolio.businesses ?? []).map((biz) => {
        if (biz.isPaused) return biz;
        let runningBiz = { ...biz };
        let totalRevForSpan = 0;
        let totalNetForSpan = 0;
        let lastNet = runningBiz.lastDayNet ?? 0;

        // Simulate in weekly chunks for large spans while updating wear and reputation realistically
        const chunkSize = days > 30 ? 7 : 1;
        let remainingDays = days;
        while (remainingDays > 0) {
          const stepDays = Math.min(chunkSize, remainingDays);
          const econ = computeBusinessEconomics(runningBiz, effectiveEvent);
          const variance = days === 1 ? 0.9 + Math.random() * 0.2 : 0.95 + Math.random() * 0.1;
          const revStep = econ.dailyRevenue * stepDays * variance;
          const netStep = econ.dailyNetProfit * stepDays * variance;

          totalRevForSpan += revStep;
          totalNetForSpan += netStep;
          lastNet = Number((netStep / stepDays).toFixed(2));

          const wear =
            0.55 * stepDays * (runningBiz.strategy === 'Growth' ? 1.15 : 1.0) * wearMultiplier;
          const nextCond = Math.max(20, Number(((runningBiz.condition ?? 100) - wear).toFixed(1)));
          const repStep =
            (runningBiz.condition ?? 100) >= 65
              ? (0.55 + runningBiz.marketingLevel * 0.14) * stepDays
              : -0.45 * stepDays;
          const nextRep = Math.max(
            20,
            Math.min(100, Number(((runningBiz.reputation ?? 55) + repStep).toFixed(1)))
          );

          runningBiz = {
            ...runningBiz,
            condition: nextCond,
            reputation: nextRep,
            daysActive: (runningBiz.daysActive ?? 0) + stepDays,
          };
          remainingDays -= stepDays;
        }

        const revRounded = Number(totalRevForSpan.toFixed(2));
        const netRounded = Number(totalNetForSpan.toFixed(2));
        businessNetPayout += netRounded;

        return {
          ...runningBiz,
          totalRevenueEarned: Number((biz.totalRevenueEarned + revRounded).toFixed(2)),
          totalNetProfitEarned: Number((biz.totalNetProfitEarned + netRounded).toFixed(2)),
          lastDayNet: lastNet,
        };
      });
      businessNetPayout = Number(businessNetPayout.toFixed(2));

      const totalCashInflow = Number((dividendPayout + cashInterest + businessNetPayout).toFixed(2));

      setPortfolio((prev) => {
        const addedEntries = [];
        const nowIso = new Date().toISOString();
        if (dividendPayout >= 0.5) {
          addedEntries.push({
            id: `div-${Date.now()}`,
            type: 'DEPOSIT' as const,
            amount: dividendPayout,
            createdAt: nowIso,
            note: `${days}-day dividend payout${hasBoost ? ' (2x Boosted)' : ''}`,
          });
        }
        if (cashInterest >= 0.5) {
          addedEntries.push({
            id: `int-${Date.now()}-c`,
            type: 'DEPOSIT' as const,
            amount: cashInterest,
            createdAt: nowIso,
            note: `${days}-day cash interest sweep (5% APY)`,
          });
        }
        if (Math.abs(businessNetPayout) >= 0.5) {
          addedEntries.push({
            id: `biz-${Date.now()}-p`,
            type: businessNetPayout >= 0 ? ('DEPOSIT' as const) : ('WITHDRAWAL' as const),
            amount: Math.abs(businessNetPayout),
            createdAt: nowIso,
            note: `${days}-day net profit from owned businesses`,
          });
        }

        return {
          ...prev,
          cash: Number(Math.max(0, prev.cash + totalCashInflow).toFixed(2)),
          totalDividendsEarned: Number((prev.totalDividendsEarned + dividendPayout).toFixed(2)),
          totalBusinessProfit: Number((prev.totalBusinessProfit + businessNetPayout).toFixed(2)),
          businesses: updatedBusinesses,
          marketDayOffset: prev.marketDayOffset + days,
          activeEvent: chosenEvent ?? prev.activeEvent,
          cashTransactions: [...addedEntries, ...prev.cashTransactions],
        };
      });

      if (chosenEvent) {
        setSecondsToNextNews(NEWS_INTERVAL_SECONDS);
      }

      const incomeParts: string[] = [];
      if (businessNetPayout >= 0.5) incomeParts.push(`${formatCurrency(businessNetPayout)} biz profit`);
      if (dividendPayout >= 0.5) incomeParts.push(`${formatCurrency(dividendPayout)} dividends`);
      if (cashInterest >= 0.5) incomeParts.push(`${formatCurrency(cashInterest)} interest`);

      if (incomeParts.length > 0 && chosenEvent) {
        showToast(`${chosenEvent.title} · Earned ${incomeParts.join(' + ')}`);
      } else if (incomeParts.length > 0) {
        showToast(`+${days} day${days > 1 ? 's' : ''} · Earned ${incomeParts.join(' + ')}`);
      } else if (chosenEvent) {
        showToast(`Breaking News: ${chosenEvent.title}`);
      } else {
        showToast(`Simulated ${days} market day${days > 1 ? 's' : ''} forward`);
      }
    },
    [
      assets,
      pickRandomEvent,
      portfolio.activeEvent,
      portfolio.businesses,
      portfolio.cash,
      portfolio.holdings,
      portfolio.purchasedItemIds,
      showToast,
      stepMarketPrices,
    ]
  );

  const summary = useMemo(
    () => computePortfolioSummary(portfolio, assets),
    [portfolio, assets]
  );

  const insights = useMemo(
    () => generateAdvisorInsights(portfolio, summary, assets),
    [portfolio, summary, assets]
  );

  // Run background catch-up simulation when returning after leaving/closing the app
  const liveRef = useRef({ portfolio, assets, liveQuotes, secondsToNextNews });
  liveRef.current = { portfolio, assets, liveQuotes, secondsToNextNews };
  const hiddenAtRef = useRef<number | null>(null);
  const startupCheckedRef = useRef(false);

  const applyOfflineCatchUp = useCallback(
    (elapsedMs: number) => {
      if (elapsedMs < 15000) return;
      const { portfolio: currPort, assets: currAssets, liveQuotes: isLive, secondsToNextNews: currCountdown } =
        liveRef.current;
      if (!isLive) return;

      const elapsedSec = Math.floor(elapsedMs / 1000);
      const totalCountdownOffset = NEWS_INTERVAL_SECONDS - currCountdown + elapsedSec;
      const daysPassed = Math.min(365, Math.floor(totalCountdownOffset / NEWS_INTERVAL_SECONDS));
      const nextCountdown = Math.max(
        1,
        NEWS_INTERVAL_SECONDS - (totalCountdownOffset % NEWS_INTERVAL_SECONDS)
      );
      setSecondsToNextNews(nextCountdown);

      const finalEvent =
        daysPassed >= 1 ? pickRandomEvent(currPort.activeEvent?.id) : currPort.activeEvent;

      if (daysPassed >= 1) {
        stepMarketPrices(daysPassed, finalEvent ?? undefined);
      } else {
        const microSteps = Math.min(45, Math.max(1, Math.floor(elapsedSec / 4)));
        for (let i = 0; i < microSteps; i++) {
          stepMarketPrices(0);
        }
      }

      if (daysPassed === 0) {
        showToast(`Market synced (${formatAwayDuration(elapsedMs)} away)`);
        return;
      }

      const assetMap = new Map(currAssets.map((a) => [a.ticker, a]));
      const hasBoost = currPort.purchasedItemIds.includes('upgrade-dividend-boost');
      const hasCashYield = currPort.purchasedItemIds.includes('upgrade-cash-yield');
      const hasWearShield = currPort.purchasedItemIds.includes('upgrade-auto-rebalance');
      const multiplier = hasBoost ? 2 : 1;
      const wearMultiplier = hasWearShield ? 0.5 : 1;

      let dividendPayout = 0;
      for (const h of currPort.holdings) {
        const asset = assetMap.get(h.ticker);
        if (!asset || asset.dividendYield <= 0) continue;
        const annualDiv = h.shares * asset.price * (asset.dividendYield / 100);
        dividendPayout += (annualDiv / 365) * daysPassed * multiplier;
      }
      dividendPayout = Number(dividendPayout.toFixed(2));

      const cashInterest = hasCashYield
        ? Number((((currPort.cash * 0.05) / 365) * daysPassed).toFixed(2))
        : 0;

      let businessNetPayout = 0;
      const updatedBusinesses = (currPort.businesses ?? []).map((biz) => {
        if (biz.isPaused) return biz;
        let runningBiz = { ...biz };
        let totalRev = 0;
        let totalNet = 0;
        let lastNet = runningBiz.lastDayNet ?? 0;

        const chunkSize = daysPassed > 30 ? 7 : 1;
        let rem = daysPassed;
        while (rem > 0) {
          const stepDays = Math.min(chunkSize, rem);
          const econ = computeBusinessEconomics(runningBiz, finalEvent ?? null);
          const variance = 0.94 + Math.random() * 0.12;
          const revStep = econ.dailyRevenue * stepDays * variance;
          const netStep = econ.dailyNetProfit * stepDays * variance;
          totalRev += revStep;
          totalNet += netStep;
          lastNet = Number((netStep / stepDays).toFixed(2));

          const wear =
            0.55 * stepDays * (runningBiz.strategy === 'Growth' ? 1.15 : 1.0) * wearMultiplier;
          const nextCond = Math.max(20, Number(((runningBiz.condition ?? 100) - wear).toFixed(1)));
          const repStep =
            (runningBiz.condition ?? 100) >= 65
              ? (0.55 + runningBiz.marketingLevel * 0.14) * stepDays
              : -0.45 * stepDays;
          const nextRep = Math.max(
            20,
            Math.min(100, Number(((runningBiz.reputation ?? 55) + repStep).toFixed(1)))
          );

          runningBiz = {
            ...runningBiz,
            condition: nextCond,
            reputation: nextRep,
            daysActive: (runningBiz.daysActive ?? 0) + stepDays,
          };
          rem -= stepDays;
        }

        const netRounded = Number(totalNet.toFixed(2));
        businessNetPayout += netRounded;
        return {
          ...runningBiz,
          totalRevenueEarned: Number((biz.totalRevenueEarned + totalRev).toFixed(2)),
          totalNetProfitEarned: Number((biz.totalNetProfitEarned + netRounded).toFixed(2)),
          lastDayNet: lastNet,
        };
      });
      businessNetPayout = Number(businessNetPayout.toFixed(2));

      const totalEarned = Number((dividendPayout + cashInterest + businessNetPayout).toFixed(2));
      const nowIso = new Date().toISOString();

      setPortfolio((prev) => {
        const addedEntries = [];
        if (dividendPayout >= 0.5) {
          addedEntries.push({
            id: `div-away-${Date.now()}`,
            type: 'DEPOSIT' as const,
            amount: dividendPayout,
            createdAt: nowIso,
            note: `Offline ${daysPassed}-day dividend payout`,
          });
        }
        if (cashInterest >= 0.5) {
          addedEntries.push({
            id: `int-away-${Date.now()}`,
            type: 'DEPOSIT' as const,
            amount: cashInterest,
            createdAt: nowIso,
            note: `Offline ${daysPassed}-day cash interest (5% APY)`,
          });
        }
        if (Math.abs(businessNetPayout) >= 0.5) {
          addedEntries.push({
            id: `biz-away-${Date.now()}`,
            type: businessNetPayout >= 0 ? ('DEPOSIT' as const) : ('WITHDRAWAL' as const),
            amount: Math.abs(businessNetPayout),
            createdAt: nowIso,
            note: `Offline ${daysPassed}-day business net profit`,
          });
        }

        return {
          ...prev,
          cash: Number(Math.max(0, prev.cash + totalEarned).toFixed(2)),
          totalDividendsEarned: Number((prev.totalDividendsEarned + dividendPayout).toFixed(2)),
          totalBusinessProfit: Number(((prev.totalBusinessProfit ?? 0) + businessNetPayout).toFixed(2)),
          businesses: updatedBusinesses,
          marketDayOffset: prev.marketDayOffset + daysPassed,
          activeEvent: finalEvent ?? prev.activeEvent,
          cashTransactions: [...addedEntries, ...prev.cashTransactions],
          lastActiveAt: Date.now(),
        };
      });

      const awayStr = formatAwayDuration(elapsedMs);
      const earnedLabel =
        totalEarned >= 0.5 ? ` · Earned ${formatCurrency(totalEarned)}` : '';
      showToast(
        `Welcome back (${awayStr} away): ${daysPassed} market day${daysPassed > 1 ? 's' : ''} ran${earnedLabel}`
      );
    },
    [pickRandomEvent, showToast, stepMarketPrices]
  );

  // Startup catch-up when returning after closing the browser
  useEffect(() => {
    if (startupCheckedRef.current) return;
    startupCheckedRef.current = true;
    try {
      const savedTs = Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
      const fallbackTs = liveRef.current.portfolio.lastActiveAt ?? 0;
      const lastTs = Math.max(savedTs, fallbackTs);
      if (lastTs > 0) {
        const elapsed = Date.now() - lastTs;
        if (elapsed >= 15000) {
          applyOfflineCatchUp(elapsed);
        }
      }
      localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
    } catch {
      // Ignore storage access errors
    }
  }, [applyOfflineCatchUp]);

  // Background heartbeat & tab visibility catch-up
  useEffect(() => {
    const heartbeat = setInterval(() => {
      try {
        localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch {
        // Ignore
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        try {
          localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
        } catch {
          // Ignore
        }
      } else if (document.visibilityState === 'visible') {
        const refTs = hiddenAtRef.current ?? Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0);
        hiddenAtRef.current = null;
        if (refTs > 0) {
          const elapsed = Date.now() - refTs;
          if (elapsed >= 15000) {
            applyOfflineCatchUp(elapsed);
          }
        }
      }
    };

    const handleUnload = () => {
      try {
        localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch {
        // Ignore
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [applyOfflineCatchUp]);

  // Evaluate and grant Leaderboard & Milestone Awards automatically
  useEffect(() => {
    const itemLocations = portfolio.itemLocations ?? {};
    const ownedPhysical = STORE_ITEMS.filter(
      (i) =>
        portfolio.purchasedItemIds.includes(i.id) &&
        (i.category === 'Car' || i.category === 'Home' || i.category === 'Lifestyle')
    );
    const propertyValue = ownedPhysical.reduce((sum, item) => {
      const reg = getMapRegion(itemLocations[item.id] ?? portfolio.homeRegionId ?? DEFAULT_REGION_ID);
      return sum + Math.round(item.price * (1 + reg.propertyBonusPercent / 100));
    }, 0);
    const businessEquity = (portfolio.businesses ?? []).reduce((sum, biz) => {
      const econ = computeBusinessEconomics(biz, portfolio.activeEvent);
      return sum + econ.sellValuation;
    }, 0);
    const totalWealth = Math.round(summary.totalNetWorth + propertyValue + businessEquity);

    const days = Math.max(0, portfolio.marketDayOffset);
    const rivalTotals = LEADERBOARD_RIVALS.map((r) => {
      const gf = Math.pow(1 + r.dailyGrowthRate, days);
      return (
        Math.round(r.baseStockCash * gf) +
        Math.round(r.baseProperties * (1 + Math.min(0.35, days * 0.00018))) +
        Math.round(r.baseBusinessEquity * gf)
      );
    });
    const betterCount = rivalTotals.filter((t) => t > totalWealth).length;
    const playerRank = betterCount + 1;

    const uniqueHubs = new Set<string>();
    for (const b of portfolio.businesses ?? []) {
      uniqueHubs.add(getMapRegion(b.regionId).id);
    }
    for (const item of ownedPhysical) {
      uniqueHubs.add(getMapRegion(itemLocations[item.id] ?? portfolio.homeRegionId ?? DEFAULT_REGION_ID).id);
    }

    const earnedSet = new Set(portfolio.earnedAwards ?? []);
    const newlyUnlocked = AWARD_CATALOG.filter((award) => {
      if (earnedSet.has(award.id)) return false;
      if (award.id === 'award-top-5') return playerRank <= 5;
      if (award.id === 'award-podium') return playerRank <= 3;
      if (award.id === 'award-rank-1') return playerRank === 1;
      if (award.id === 'award-global-mogul') return uniqueHubs.size >= 2;
      if (award.id === 'award-half-million') return totalWealth >= 500000;
      if (award.id === 'award-millionaire') return totalWealth >= 1000000;
      if (award.id === 'award-new-life') return (portfolio.lifeNumber ?? 1) >= 2;
      return false;
    });

    if (newlyUnlocked.length === 0) return;

    const totalBonus = newlyUnlocked.reduce((sum, a) => sum + a.bonusCash, 0);
    const nowIso = new Date().toISOString();
    setPortfolio((prev) => {
      const prevSet = new Set(prev.earnedAwards ?? []);
      const fresh = newlyUnlocked.filter((a) => !prevSet.has(a.id));
      if (fresh.length === 0) return prev;
      const bonus = fresh.reduce((sum, a) => sum + a.bonusCash, 0);
      return {
        ...prev,
        cash: Number((prev.cash + bonus).toFixed(2)),
        earnedAwards: [...(prev.earnedAwards ?? []), ...fresh.map((a) => a.id)],
        cashTransactions: [
          ...fresh.map((a) => ({
            id: `award-${a.id}-${Date.now()}`,
            type: 'DEPOSIT' as const,
            amount: a.bonusCash,
            createdAt: nowIso,
            note: `Leaderboard Award: ${a.title}`,
          })),
          ...prev.cashTransactions,
        ],
      };
    });

    showToast(
      `Award Unlocked: ${newlyUnlocked[0].title} (+${formatCurrency(totalBonus, 0)})`
    );
  }, [
    portfolio.purchasedItemIds,
    portfolio.itemLocations,
    portfolio.homeRegionId,
    portfolio.businesses,
    portfolio.activeEvent,
    portfolio.marketDayOffset,
    portfolio.earnedAwards,
    portfolio.lifeNumber,
    summary.totalNetWorth,
    showToast,
  ]);

  const handleOpenTrade = (
    ticker?: string,
    side: OrderSide = 'BUY',
    dollarAmount?: number,
    orderType: OrderType = 'MARKET'
  ) => {
    setTradeModal({
      isOpen: true,
      ticker: ticker || selectedTicker,
      side,
      dollarAmount,
      orderType,
    });
  };

  const handleSubmitTrade = ({
    ticker,
    side,
    orderType,
    shares,
    limitPrice,
    scheduledAt,
    scheduledLabel,
  }: {
    ticker: string;
    side: OrderSide;
    orderType: OrderType;
    shares: number;
    limitPrice?: number;
    scheduledAt?: string;
    scheduledLabel?: string;
  }) => {
    const asset = assets.find((a) => a.ticker === ticker);
    if (!asset) return;
    setSelectedTicker(ticker);

    const execPrice = orderType === 'LIMIT' && limitPrice ? limitPrice : asset.price;
    const totalAmount = Number((shares * execPrice).toFixed(2));
    const orderId = `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    if (orderType === 'LIMIT' || orderType === 'SCHEDULED') {
      const newOrder: TradeOrder = {
        id: orderId,
        ticker,
        side,
        orderType,
        status: 'OPEN',
        shares,
        pricePerShare: execPrice,
        limitPrice: orderType === 'LIMIT' ? execPrice : undefined,
        scheduledAt: orderType === 'SCHEDULED' ? scheduledAt : undefined,
        scheduledLabel: orderType === 'SCHEDULED' ? scheduledLabel : undefined,
        totalAmount,
        createdAt: new Date().toISOString(),
      };
      setPortfolio((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
      }));
      showToast(
        orderType === 'SCHEDULED'
          ? `Scheduled ${side} of ${formatShares(shares)} ${ticker} for ${scheduledLabel}`
          : `Limit ${side} order placed for ${formatShares(shares)} ${ticker} @ ${formatCurrency(execPrice)}`
      );
      return;
    }

    let realizedGainNote = '';

    setPortfolio((prev) => {
      let nextCash = prev.cash;
      let nextHoldings = [...prev.holdings];
      let nextDayPL = prev.dayTradeRealizedPL;
      let nextDayCount = prev.dayTradesCount;

      if (side === 'BUY') {
        if (nextCash + 0.01 < totalAmount) return prev;
        nextCash = Number(Math.max(0, nextCash - totalAmount).toFixed(2));
        const idx = nextHoldings.findIndex((h) => h.ticker === ticker);
        if (idx >= 0) {
          const existing = nextHoldings[idx];
          const totalShares = existing.shares + shares;
          const newAvg = (existing.shares * existing.averageCost + totalAmount) / totalShares;
          nextHoldings[idx] = {
            ticker,
            shares: Number(totalShares.toFixed(6)),
            averageCost: Number(newAvg.toFixed(4)),
          };
        } else {
          nextHoldings.push({
            ticker,
            shares: Number(shares.toFixed(6)),
            averageCost: execPrice,
          });
        }
        nextDayCount += 1;
      } else {
        const idx = nextHoldings.findIndex((h) => h.ticker === ticker);
        if (idx < 0) return prev;
        const existing = nextHoldings[idx];
        const actualShares = Math.min(existing.shares, shares);
        const proceeds = Number((actualShares * execPrice).toFixed(2));
        const realized = proceeds - actualShares * existing.averageCost;
        nextDayPL = Number((nextDayPL + realized).toFixed(2));
        nextDayCount += 1;
        realizedGainNote = ` (${formatSignedCurrency(realized)} P&L)`;

        nextCash = Number((nextCash + proceeds).toFixed(2));
        const remaining = Number((existing.shares - actualShares).toFixed(6));
        if (remaining <= 0.0001) {
          nextHoldings = nextHoldings.filter((h) => h.ticker !== ticker);
        } else {
          nextHoldings[idx] = { ...existing, shares: remaining };
        }
      }

      const filledOrder: TradeOrder = {
        id: orderId,
        ticker,
        side,
        orderType: 'MARKET',
        status: 'FILLED',
        shares,
        pricePerShare: execPrice,
        totalAmount,
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        cash: nextCash,
        holdings: nextHoldings,
        orders: [filledOrder, ...prev.orders],
        dayTradeRealizedPL: nextDayPL,
        dayTradesCount: nextDayCount,
      };
    });

    showToast(
      `${side === 'BUY' ? 'Bought' : 'Sold'} ${formatShares(shares)} ${ticker} for ${formatCurrency(totalAmount)}${realizedGainNote}`
    );
  };

  const handleInstantDayTrade = (ticker: string, side: OrderSide, dollarAmount: number) => {
    const asset = assets.find((a) => a.ticker === ticker);
    if (!asset || asset.price <= 0) return;

    if (side === 'BUY' && dollarAmount > portfolio.cash + 0.01) {
      showToast(`Need ${formatCurrency(dollarAmount - portfolio.cash)} more cash`);
      return;
    }

    const shares = Number((dollarAmount / asset.price).toFixed(6));
    handleSubmitTrade({
      ticker,
      side,
      orderType: 'MARKET',
      shares,
    });
  };

  const handleAddCustomTicker = (
    rawTicker: string,
    name: string,
    sector: AssetSector,
    startingPrice: number
  ) => {
    const ticker = rawTicker.trim().toUpperCase();
    const existing = assets.find((a) => a.ticker === ticker);
    if (existing) {
      setSelectedTicker(existing.ticker);
      showToast(`${ticker} is already in StockSim`);
      return;
    }

    const newAsset = buildCustomStockAsset(ticker, name, sector, startingPrice);
    setAssets((prev) => [newAsset, ...prev]);
    setSelectedTicker(ticker);
    setPortfolio((prev) => ({
      ...prev,
      customTickers: [
        ...(prev.customTickers ?? []),
        { ticker, name: newAsset.name, sector, startingPrice: newAsset.price },
      ],
      watchlist: prev.watchlist.includes(ticker) ? prev.watchlist : [ticker, ...prev.watchlist],
    }));
    showToast(`Added ${ticker} (${newAsset.name}) to StockSim`);
  };

  const handleCashAction = (type: 'DEPOSIT' | 'WITHDRAWAL', amount: number, note: string) => {
    setPortfolio((prev) => ({
      ...prev,
      cash:
        type === 'DEPOSIT'
          ? Number((prev.cash + amount).toFixed(2))
          : Number(Math.max(0, prev.cash - amount).toFixed(2)),
      cashTransactions: [
        {
          id: `cash-${Date.now()}`,
          type,
          amount,
          createdAt: new Date().toISOString(),
          note,
        },
        ...prev.cashTransactions,
      ],
    }));
    showToast(
      type === 'DEPOSIT'
        ? `Deposited ${formatCurrency(amount)} into your account`
        : `Withdrew ${formatCurrency(amount)} from your account`
    );
  };

  const handleResetAccount = () => {
    setPortfolio(INITIAL_PORTFOLIO_STATE);
    setAssets(INITIAL_MARKET_ASSETS);
    setSecondsToNextNews(NEWS_INTERVAL_SECONDS);
    showToast('Starter portfolio restored ($100,000 balance)');
  };

  const handleToggleWatchlist = (ticker: string) => {
    setPortfolio((prev) => {
      const exists = prev.watchlist.includes(ticker);
      return {
        ...prev,
        watchlist: exists
          ? prev.watchlist.filter((t) => t !== ticker)
          : [...prev.watchlist, ticker],
      };
    });
  };

  const handleCancelOrder = (orderId: string) => {
    setPortfolio((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId && o.status === 'OPEN' ? { ...o, status: 'CANCELLED' } : o
      ),
    }));
    showToast('Pending order cancelled');
  };

  const handleUpdateGoal = (goal: WealthGoal) => {
    setPortfolio((prev) => ({ ...prev, goal }));
  };

  const handleBuyStoreItem = (item: StoreItem) => {
    if (portfolio.purchasedItemIds.includes(item.id)) return;
    if (portfolio.cash < item.price) {
      showToast(`Need ${formatCurrency(item.price - portfolio.cash, 0)} more cash for ${item.name}`);
      return;
    }

    setPortfolio((prev) => ({
      ...prev,
      cash: Number((prev.cash - item.price).toFixed(2)),
      purchasedItemIds: [...prev.purchasedItemIds, item.id],
      privateClientTheme:
        item.id === 'upgrade-private-theme' ? true : prev.privateClientTheme,
      storePurchases: [
        {
          id: `store-${Date.now()}`,
          itemId: item.id,
          itemName: item.name,
          price: item.price,
          type: 'BUY',
          createdAt: new Date().toISOString(),
        },
        ...prev.storePurchases,
      ],
    }));

    showToast(`Unlocked ${item.name} for ${formatCurrency(item.price, 0)}`);
  };

  const handleSellBackStoreItem = (item: StoreItem) => {
    if (!portfolio.purchasedItemIds.includes(item.id)) return;
    const refund = Math.round(item.price * 0.8);

    setPortfolio((prev) => ({
      ...prev,
      cash: Number((prev.cash + refund).toFixed(2)),
      purchasedItemIds: prev.purchasedItemIds.filter((id) => id !== item.id),
      storePurchases: [
        {
          id: `store-sell-${Date.now()}`,
          itemId: item.id,
          itemName: item.name,
          price: refund,
          type: 'SELL_BACK',
          createdAt: new Date().toISOString(),
        },
        ...prev.storePurchases,
      ],
    }));

    showToast(`Sold ${item.name} back for ${formatCurrency(refund, 0)} cash`);
  };

  const handleTogglePrivateTheme = () => {
    setPortfolio((prev) => ({ ...prev, privateClientTheme: !prev.privateClientTheme }));
  };

  const handleStartBusiness = (
    blueprint: BusinessBlueprint,
    customName: string,
    regionId: MapRegionId = DEFAULT_REGION_ID
  ) => {
    if (portfolio.cash < blueprint.startupCost) {
      showToast(`Need ${formatCurrency(blueprint.startupCost - portfolio.cash, 0)} more cash`);
      return;
    }
    const cleanName = customName.trim() || blueprint.defaultName;
    const region = getMapRegion(regionId);
    const newBiz: OwnedBusiness = {
      id: `biz-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      blueprintId: blueprint.id,
      name: cleanName,
      sector: blueprint.sector,
      regionId,
      startupCost: blueprint.startupCost,
      investedUpgrades: 0,
      level: 1,
      staffCount: 0,
      marketingLevel: 0,
      strategy: 'Steady',
      baseDailyRevenue: blueprint.baseDailyRevenue,
      baseDailyUpkeep: blueprint.baseDailyUpkeep,
      totalRevenueEarned: 0,
      totalNetProfitEarned: 0,
      reputation: 55,
      condition: 100,
      daysActive: 0,
      lastDayNet: 0,
      isPaused: false,
      foundedAt: new Date().toISOString(),
    };
    setPortfolio((prev) => ({
      ...prev,
      cash: Number((prev.cash - blueprint.startupCost).toFixed(2)),
      businesses: [newBiz, ...(prev.businesses ?? [])],
      cashTransactions: [
        {
          id: `biz-start-${Date.now()}`,
          type: 'WITHDRAWAL',
          amount: blueprint.startupCost,
          createdAt: new Date().toISOString(),
          note: `Started business: ${cleanName} (${region.shortLabel})`,
        },
        ...prev.cashTransactions,
      ],
    }));
    showToast(`Launched ${cleanName} in ${region.shortLabel} for ${formatCurrency(blueprint.startupCost, 0)}`);
  };

  const handleUpgradeBusiness = (businessId: string, kind: 'ops' | 'staff' | 'marketing') => {
    const target = (portfolio.businesses ?? []).find((b) => b.id === businessId);
    if (!target) return;
    const econ = computeBusinessEconomics(target, portfolio.activeEvent);
    const cost =
      kind === 'ops'
        ? econ.upgradeOpsCost
        : kind === 'staff'
          ? econ.hireStaffCost
          : econ.marketingCost;

    if (portfolio.cash < cost) {
      showToast(`Need ${formatCurrency(cost - portfolio.cash, 0)} more cash to upgrade`);
      return;
    }

    const label =
      kind === 'ops'
        ? 'Operations Lv ' + (target.level + 1)
        : kind === 'staff'
          ? 'Hired team member'
          : 'Marketing Lv ' + (target.marketingLevel + 1);

    setPortfolio((prev) => ({
      ...prev,
      cash: Number((prev.cash - cost).toFixed(2)),
      businesses: (prev.businesses ?? []).map((b) => {
        if (b.id !== businessId) return b;
        return {
          ...b,
          investedUpgrades: b.investedUpgrades + cost,
          level: kind === 'ops' ? Math.min(5, b.level + 1) : b.level,
          staffCount: kind === 'staff' ? Math.min(10, b.staffCount + 1) : b.staffCount,
          marketingLevel:
            kind === 'marketing' ? Math.min(6, b.marketingLevel + 1) : b.marketingLevel,
        };
      }),
      cashTransactions: [
        {
          id: `biz-upg-${Date.now()}`,
          type: 'WITHDRAWAL',
          amount: cost,
          createdAt: new Date().toISOString(),
          note: `${target.name}: ${label}`,
        },
        ...prev.cashTransactions,
      ],
    }));
    showToast(`${target.name}: ${label} (${formatCurrency(cost, 0)})`);
  };

  const handleChangeBusinessStrategy = (businessId: string, strategy: BusinessStrategy) => {
    setPortfolio((prev) => ({
      ...prev,
      businesses: (prev.businesses ?? []).map((b) =>
        b.id === businessId ? { ...b, strategy } : b
      ),
    }));
    showToast(`Updated operating strategy to ${strategy}`);
  };

  const handleTogglePauseBusiness = (businessId: string) => {
    setPortfolio((prev) => ({
      ...prev,
      businesses: (prev.businesses ?? []).map((b) =>
        b.id === businessId ? { ...b, isPaused: !b.isPaused } : b
      ),
    }));
  };

  const handleMaintainBusiness = (businessId: string) => {
    const target = (portfolio.businesses ?? []).find((b) => b.id === businessId);
    if (!target) return;
    const econ = computeBusinessEconomics(target, portfolio.activeEvent);
    if (econ.maintenanceCost <= 0) return;
    if (portfolio.cash < econ.maintenanceCost) {
      showToast(`Need ${formatCurrency(econ.maintenanceCost - portfolio.cash, 0)} more cash for repairs`);
      return;
    }
    setPortfolio((prev) => ({
      ...prev,
      cash: Number((prev.cash - econ.maintenanceCost).toFixed(2)),
      businesses: (prev.businesses ?? []).map((b) =>
        b.id === businessId ? { ...b, condition: 100 } : b
      ),
      cashTransactions: [
        {
          id: `biz-maint-${Date.now()}`,
          type: 'WITHDRAWAL',
          amount: econ.maintenanceCost,
          createdAt: new Date().toISOString(),
          note: `${target.name}: Facility & equipment maintenance`,
        },
        ...prev.cashTransactions,
      ],
    }));
    showToast(`Restored ${target.name} condition to 100% (${formatCurrency(econ.maintenanceCost, 0)})`);
  };

  const handleSellBusiness = (businessId: string) => {
    const target = (portfolio.businesses ?? []).find((b) => b.id === businessId);
    if (!target) return;
    const econ = computeBusinessEconomics(target, portfolio.activeEvent);
    setPortfolio((prev) => ({
      ...prev,
      cash: Number((prev.cash + econ.sellValuation).toFixed(2)),
      businesses: (prev.businesses ?? []).filter((b) => b.id !== businessId),
      cashTransactions: [
        {
          id: `biz-sell-${Date.now()}`,
          type: 'DEPOSIT',
          amount: econ.sellValuation,
          createdAt: new Date().toISOString(),
          note: `Sold business: ${target.name}`,
        },
        ...prev.cashTransactions,
      ],
    }));
    showToast(`Sold ${target.name} for ${formatCurrency(econ.sellValuation, 0)}`);
  };

  const handlePlaceProperty = (itemId: string, regionId: MapRegionId) => {
    const region = getMapRegion(regionId);
    setPortfolio((prev) => ({
      ...prev,
      itemLocations: {
        ...(prev.itemLocations ?? {}),
        [itemId]: regionId,
      },
    }));
    showToast(`Placed asset in ${region.name} (+${region.propertyBonusPercent}% prestige bonus)`);
  };

  const handleRelocateBusiness = (businessId: string, regionId: MapRegionId) => {
    const region = getMapRegion(regionId);
    setPortfolio((prev) => ({
      ...prev,
      businesses: (prev.businesses ?? []).map((b) =>
        b.id === businessId ? { ...b, regionId } : b
      ),
    }));
    showToast(`Relocated business HQ to ${region.name}`);
  };

  const handleUpdateProfile = ({
    name,
    bio,
    homeRegionId,
  }: {
    name: string;
    bio: string;
    homeRegionId: MapRegionId;
  }) => {
    setPortfolio((prev) => ({
      ...prev,
      playerName: name,
      playerBio: bio,
      homeRegionId,
    }));
    showToast(`Updated profile for ${name}`);
  };

  const handleStartNewLife = ({
    name,
    bio,
    regionId,
    startingCash,
    starterGoalTitle,
  }: {
    name: string;
    bio: string;
    regionId: MapRegionId;
    startingCash: number;
    starterGoalTitle: string;
  }) => {
    const nextLife = (portfolio.lifeNumber ?? 1) + 1;
    const nowIso = new Date().toISOString();
    setPortfolio({
      ...INITIAL_PORTFOLIO_STATE,
      playerName: name,
      playerBio: bio,
      homeRegionId: regionId,
      lifeNumber: nextLife,
      earnedAwards: [],
      cash: startingCash,
      holdings: [],
      orders: [],
      businesses: [],
      purchasedItemIds: [],
      storePurchases: [],
      itemLocations: {},
      totalDividendsEarned: 0,
      totalBusinessProfit: 0,
      dayTradeRealizedPL: 0,
      dayTradesCount: 0,
      marketDayOffset: 0,
      activeEvent: null,
      goal: {
        title: starterGoalTitle,
        targetAmount: 350000,
        monthlyContribution: 1500,
        targetYears: 8,
        riskPreference: 'Balanced',
      },
      cashTransactions: [
        {
          id: `life-${nextLife}-${Date.now()}`,
          type: 'DEPOSIT',
          amount: startingCash,
          createdAt: nowIso,
          note: `Life #${nextLife} starting capital (${getMapRegion(regionId).shortLabel})`,
        },
      ],
      lastActiveAt: Date.now(),
    });
    setAssets(INITIAL_MARKET_ASSETS);
    try {
      localStorage.removeItem(MARKET_SNAPSHOT_KEY);
      localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
    } catch {
      // Ignore
    }
    showToast(`Started Life #${nextLife} as ${name} in ${getMapRegion(regionId).shortLabel}!`);
  };

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'markets', label: 'Markets', icon: LineChart },
    { id: 'advisor', label: 'Wealth Plan', icon: Compass },
    { id: 'rewards', label: 'Shop & Garage', icon: ShoppingBag },
    { id: 'businesses', label: 'Businesses', icon: Briefcase },
    { id: 'map', label: 'World Map', icon: MapPin },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'activity', label: 'Activity', icon: ReceiptText },
  ];

  const activeBreadcrumb = navItems.find((n) => n.id === activeTab)?.label ?? 'Overview';
  const simTimeline = formatSimTimeline(portfolio.marketDayOffset);
  const formattedClock = currentTime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="min-h-screen flex bg-[#f2f4f7] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[248px] md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 overflow-y-auto">
        <div
          className={`h-16 px-6 flex items-center shrink-0 border-b ${
            portfolio.privateClientTheme
              ? 'bg-emerald-950 border-emerald-900 text-white'
              : 'border-slate-200 text-slate-900'
          }`}
        >
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            StockSim
          </span>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <div className="text-slate-500">Account Value</div>
            <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
              {formatCurrency(summary.totalNetWorth)}
            </div>
            <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
              Cash {formatCurrency(summary.cashValue)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCashModalOpen(true)}
            className="w-full py-2 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Manage Cash
          </button>
          <div className="pt-1 text-[11px] text-slate-400">Created by E. Ensz</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white border-r border-slate-200 flex flex-col z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
                StockSim
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap ${
                      active ? 'bg-emerald-50 text-emerald-900' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCashModalOpen(true);
                }}
                className="w-full py-2 px-3 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Manage Cash ({formatCurrency(summary.cashValue, 0)})
              </button>
              <div className="text-[11px] text-slate-400">Created by E. Ensz</div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 md:pl-[248px] flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                StockSim
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 whitespace-nowrap truncate">
                {activeBreadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden lg:flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
              <span>{formattedClock}</span>
              <span aria-hidden="true">·</span>
              <span>{simTimeline.shortLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{simTimeline.formattedDate}</span>
            </div>
            <button
              type="button"
              onClick={() => handleOpenTrade()}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Trade Money
            </button>
          </div>
        </header>

        {/* Compact Top Tab Bar for Mobile / Narrow Viewports */}
        <nav
          aria-label="Section tabs"
          className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6">
          {activeTab === 'overview' && (
            <OverviewView
              state={portfolio}
              assets={assets}
              summary={summary}
              insights={insights}
              liveNewsEnabled={liveQuotes}
              secondsToNextNews={secondsToNextNews}
              formattedClock={formattedClock}
              onToggleLiveNews={() => setLiveQuotes((v) => !v)}
              onOpenTrade={handleOpenTrade}
              onOpenCash={() => setCashModalOpen(true)}
              onNavigateMarkets={(ticker) => {
                if (ticker) setSelectedTicker(ticker);
                setActiveTab('markets');
              }}
              onNavigateRewards={() => setActiveTab('rewards')}
              onNavigateBusinesses={() => setActiveTab('businesses')}
              onNavigateMap={() => setActiveTab('map')}
              onSimulateDays={handleSimulateDays}
              onTriggerRandomNews={() =>
                handleSimulateDays(1, pickRandomEvent(portfolio.activeEvent?.id))
              }
              onCancelOrder={handleCancelOrder}
            />
          )}

          {activeTab === 'markets' && (
            <MarketsView
              assets={assets}
              watchlist={portfolio.watchlist}
              purchasedItemIds={portfolio.purchasedItemIds}
              summary={summary}
              selectedTicker={selectedTicker}
              liveQuotes={liveQuotes}
              turboSpeed={turboSpeed}
              cashBalance={portfolio.cash}
              dayTradesCount={portfolio.dayTradesCount}
              dayTradeRealizedPL={portfolio.dayTradeRealizedPL}
              onSelectTicker={setSelectedTicker}
              onToggleWatchlist={handleToggleWatchlist}
              onToggleLiveQuotes={() => setLiveQuotes((v) => !v)}
              onToggleTurboSpeed={() => setTurboSpeed((v) => !v)}
              onAdvanceMarketDay={() => handleSimulateDays(1)}
              onOpenTrade={handleOpenTrade}
              onInstantDayTrade={handleInstantDayTrade}
              onAddCustomTicker={handleAddCustomTicker}
              onNavigateRewards={() => setActiveTab('rewards')}
            />
          )}

          {activeTab === 'advisor' && (
            <AdvisorView
              state={portfolio}
              summary={summary}
              onUpdateGoal={handleUpdateGoal}
              onNavigateRewards={() => setActiveTab('rewards')}
            />
          )}

          {activeTab === 'rewards' && (
            <RewardsShopView
              state={portfolio}
              summary={summary}
              onBuyItem={handleBuyStoreItem}
              onSellBackItem={handleSellBackStoreItem}
              onTogglePrivateTheme={handleTogglePrivateTheme}
              onOpenTrade={() => handleOpenTrade()}
              onNavigateMap={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'businesses' && (
            <BusinessesView
              state={portfolio}
              formattedClock={formattedClock}
              onStartBusiness={handleStartBusiness}
              onUpgradeBusiness={handleUpgradeBusiness}
              onMaintainBusiness={handleMaintainBusiness}
              onChangeStrategy={handleChangeBusinessStrategy}
              onTogglePauseBusiness={handleTogglePauseBusiness}
              onSellBusiness={handleSellBusiness}
              onSimulateDays={(days) => handleSimulateDays(days)}
              onOpenTrade={() => handleOpenTrade()}
              onNavigateMap={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'map' && (
            <WorldMapView
              state={portfolio}
              onPlaceProperty={handlePlaceProperty}
              onRelocateBusiness={handleRelocateBusiness}
              onNavigateShop={() => setActiveTab('rewards')}
              onNavigateBusinesses={() => setActiveTab('businesses')}
            />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardView
              state={portfolio}
              summary={summary}
              onUpdateProfile={handleUpdateProfile}
              onStartNewLife={handleStartNewLife}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityView
              state={portfolio}
              onCancelOrder={handleCancelOrder}
            />
          )}
        </main>

        <footer className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>StockSim · Created by E. Ensz</span>
          <span>Simulated wealth &amp; day-trading sandbox</span>
        </footer>
      </div>

      {/* Trade & Cash Modals */}
      <TradeModal
        isOpen={tradeModal.isOpen}
        onClose={() => setTradeModal({ isOpen: false })}
        assets={assets}
        holdings={portfolio.holdings}
        cashBalance={portfolio.cash}
        totalNetWorth={summary.totalNetWorth}
        initialTicker={tradeModal.ticker}
        initialSide={tradeModal.side}
        initialDollarAmount={tradeModal.dollarAmount}
        initialOrderType={tradeModal.orderType}
        onSubmitTrade={handleSubmitTrade}
      />

      <CashModal
        isOpen={cashModalOpen}
        onClose={() => setCashModalOpen(false)}
        cashBalance={portfolio.cash}
        onCashAction={handleCashAction}
        onResetAccount={handleResetAccount}
      />

      {/* Non-blocking Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
