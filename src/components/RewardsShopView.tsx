import React, { useMemo, useState } from 'react';
import { Check, Sparkles, Compass, Lock, RefreshCw, Car, Home, MapPin } from 'lucide-react';
import { DEFAULT_REGION_ID, getMapRegion } from '../data/mapRegions';
import { STORE_ITEMS } from '../data/storeItems';
import { PortfolioState, PortfolioSummary, StoreItem } from '../types/wealth';
import { formatCurrency } from '../utils/advisorEngine';

interface RewardsShopViewProps {
  state: PortfolioState;
  summary: PortfolioSummary;
  onBuyItem: (item: StoreItem) => void;
  onSellBackItem: (item: StoreItem) => void;
  onTogglePrivateTheme: () => void;
  onOpenTrade: () => void;
  onNavigateMap: () => void;
}

type ShopCategory = 'ALL' | 'Car' | 'Home' | 'Upgrade' | 'Lifestyle';

const RewardImage: React.FC<{ item: StoreItem }> = ({ item }) => {
  const [failed, setFailed] = useState(false);

  if (!item.imageUrl || failed) {
    return (
      <div className="aspect-[4/3] w-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-6 text-center border-b border-slate-200">
        {item.category === 'Car' ? (
          <Car className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
        ) : item.category === 'Home' ? (
          <Home className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
        ) : (
          <Compass className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
        )}
        <span className="text-xs font-medium text-slate-600">{item.name}</span>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-200">
      <img
        src={item.imageUrl}
        alt={item.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const RewardsShopView: React.FC<RewardsShopViewProps> = ({
  state,
  summary,
  onBuyItem,
  onSellBackItem,
  onTogglePrivateTheme,
  onOpenTrade,
  onNavigateMap,
}) => {
  const [filter, setFilter] = useState<ShopCategory>('ALL');
  const [affordableOnly, setAffordableOnly] = useState(false);
  const ownedSet = new Set(state.purchasedItemIds);

  const ownedPhysicalItems = useMemo(
    () =>
      STORE_ITEMS.filter(
        (i) => ownedSet.has(i.id) && (i.category === 'Car' || i.category === 'Home' || i.category === 'Lifestyle')
      ),
    [state.purchasedItemIds]
  );

  const ownedPropertyValue = useMemo(
    () => ownedPhysicalItems.reduce((sum, item) => sum + item.price, 0),
    [ownedPhysicalItems]
  );

  const unownedItems = useMemo(
    () => STORE_ITEMS.filter((i) => !ownedSet.has(i.id)).sort((a, b) => a.price - b.price),
    [state.purchasedItemIds]
  );

  const affordableUnownedCount = useMemo(
    () => unownedItems.filter((i) => state.cash >= i.price).length,
    [unownedItems, state.cash]
  );

  const nextGoalItem = useMemo(() => {
    if (unownedItems.length === 0) return null;
    const savingFor = unownedItems.find((i) => i.price > state.cash);
    return savingFor ?? unownedItems[unownedItems.length - 1];
  }, [unownedItems, state.cash]);

  const filteredItems = useMemo(
    () =>
      STORE_ITEMS.filter((item) => {
        const matchesCat = filter === 'ALL' ? true : item.category === filter;
        if (!matchesCat) return false;
        if (!affordableOnly) return true;
        return !ownedSet.has(item.id) && state.cash >= item.price;
      }),
    [filter, affordableOnly, state.cash, state.purchasedItemIds]
  );

  const categories: { id: ShopCategory; label: string }[] = [
    { id: 'ALL', label: `All (${STORE_ITEMS.length})` },
    { id: 'Car', label: `Cars (${STORE_ITEMS.filter((i) => i.category === 'Car').length})` },
    { id: 'Home', label: `Homes (${STORE_ITEMS.filter((i) => i.category === 'Home').length})` },
    { id: 'Upgrade', label: `App Power-Ups (${STORE_ITEMS.filter((i) => i.category === 'Upgrade').length})` },
    { id: 'Lifestyle', label: `Lifestyle (${STORE_ITEMS.filter((i) => i.category === 'Lifestyle').length})` },
  ];

  return (
    <div className="space-y-6">
      {/* Wealth & Property Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Spendable Cash</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(state.cash)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Ready to buy cars, homes, or stocks
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Cars &amp; Homes Owned</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(ownedPropertyValue, 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {ownedPhysicalItems.length} property item{ownedPhysicalItems.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Combined Net Worth</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalNetWorth + ownedPropertyValue, 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Stocks + cash + owned property
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Dividends Earned</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(state.totalDividendsEarned)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {ownedSet.has('upgrade-dividend-boost')
              ? '2.0x Dividend Accelerator active'
              : 'Passive cash from dividend stocks'}
          </div>
        </div>
      </section>

      {/* Next Milestone Progress Banner */}
      {nextGoalItem && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                {state.cash >= nextGoalItem.price
                  ? `Goal Reached: ${nextGoalItem.name}`
                  : `Saving Toward Next Item: ${nextGoalItem.name} (${formatCurrency(nextGoalItem.price, 0)})`}
              </span>
              <span className="font-mono text-slate-600 tabular-nums">
                {Math.min(100, Math.round((state.cash / nextGoalItem.price) * 100))}% funded
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, Math.round((state.cash / nextGoalItem.price) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {nextGoalItem.tagline} ·{' '}
              {state.cash >= nextGoalItem.price
                ? 'Ready to unlock right now!'
                : `Need ${formatCurrency(nextGoalItem.price - state.cash, 0)} more cash from trades or businesses.`}
            </p>
          </div>
          {state.cash >= nextGoalItem.price && (
            <button
              type="button"
              onClick={() => onBuyItem(nextGoalItem)}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Unlock for {formatCurrency(nextGoalItem.price, 0)}
            </button>
          )}
        </section>
      )}

      {/* My Garage & Properties Showcase */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              My Garage &amp; Properties
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Everything you buy with your simulated stock market cash appears here—and can be sold back for 80% cash anytime
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateMap}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Place on World Map</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrade}
              className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0"
            >
              Sell stocks to raise cash
            </button>
          </div>
        </div>

        {ownedPhysicalItems.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-slate-900">Your garage and real estate portfolio are empty</p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              You already have {formatCurrency(state.cash, 0)} in cash. Pick up your first espresso bar ($850), Swiss watch ($6,500), or save up your investing gains for a sport sedan ($28,000) or Craftsman home ($145,000).
            </p>
          </div>
        ) : (
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ownedPhysicalItems.map((item) => {
              const reg = getMapRegion((state.itemLocations ?? {})[item.id] ?? DEFAULT_REGION_ID);
              const bonusVal = Math.round((item.price * reg.propertyBonusPercent) / 100);
              return (
                <div
                  key={item.id}
                  className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50 flex flex-col justify-between"
                >
                  <div>
                    <RewardImage item={item} />
                    <div className="p-3">
                      <div className="text-xs text-slate-500">
                        {item.category} · {reg.shortLabel} (+{reg.propertyBonusPercent}%)
                      </div>
                      <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                    </div>
                  </div>
                  <div className="px-3 pb-3 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-600 tabular-nums">
                      {formatCurrency(item.price + bonusVal, 0)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSellBackItem(item)}
                      className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
                    >
                      Sell for {formatCurrency(Math.round(item.price * 0.8), 0)}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === cat.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAffordableOnly((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              affordableOnly
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Affordable Now ({affordableUnownedCount})
          </button>
        </div>

        <span className="text-xs text-slate-500 font-mono tabular-nums">
          Cash available: {formatCurrency(state.cash)}
        </span>
      </div>

      {/* Catalog Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            No unowned items in this filter match your current {formatCurrency(state.cash, 0)} cash balance
          </p>
          <p className="text-xs text-slate-500">
            Sell stocks for cash, collect business profits, or switch back to view all milestones.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('ALL');
              setAffordableOnly(false);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            Show All Catalog Items
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const isOwned = ownedSet.has(item.id);
            const canAfford = state.cash >= item.price;
            const pctFunded = Math.min(100, Math.round((state.cash / item.price) * 100));
            const resellValue = Math.round(item.price * 0.8);

            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {item.category !== 'Upgrade' && <RewardImage item={item} />}
                  <div className="p-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        {item.category === 'Upgrade' ? 'App Power-Up' : item.category}
                        <span aria-hidden="true"> · </span>
                        <span>{item.perkLabel || item.tagline}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <h3 className="text-base font-semibold text-slate-900">{item.name}</h3>
                      <span className="font-mono text-base font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatCurrency(item.price, 0)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                    {item.photoLicense && (
                      <p className="mt-2 text-[10px] text-slate-400">
                        Photo: {item.photoLicense}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-slate-200 space-y-3">
                  {!isOwned && (
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums mb-1">
                        <span>{canAfford ? 'Ready to buy' : `${pctFunded}% funded`}</span>
                        {!canAfford && (
                          <span>Need {formatCurrency(item.price - state.cash, 0)} more</span>
                        )}
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${canAfford ? 'bg-emerald-600' : 'bg-emerald-500'}`}
                          style={{ width: `${pctFunded}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    {isOwned ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Owned</span>
                        </span>

                        {item.id === 'upgrade-private-theme' ? (
                          <button
                            type="button"
                            onClick={onTogglePrivateTheme}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            {state.privateClientTheme ? 'Switch to Classic' : 'Activate Finish'}
                          </button>
                        ) : item.category !== 'Upgrade' ? (
                          <button
                            type="button"
                            onClick={() => onSellBackItem(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Sell ({formatCurrency(resellValue, 0)})</span>
                          </button>
                        ) : null}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyItem(item)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          canAfford
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? (
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {canAfford
                            ? `Buy for ${formatCurrency(item.price, 0)}`
                            : `Save ${formatCurrency(item.price - state.cash, 0)} More`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
