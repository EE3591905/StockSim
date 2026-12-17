import React, { useMemo, useState } from 'react';
import {
  Trophy,
  Pencil,
  Check,
  Award,
  Sparkles,
  RefreshCw,
  UserPlus,
  Lock,
  X,
} from 'lucide-react';
import {
  AWARD_CATALOG,
  DEFAULT_REGION_ID,
  LEADERBOARD_RIVALS,
  LIFE_ORIGINS,
  MAP_REGIONS,
  getMapRegion,
} from '../data/mapRegions';
import { STORE_ITEMS } from '../data/storeItems';
import { computeBusinessEconomics } from '../data/businessData';
import { MapRegionId, PortfolioState, PortfolioSummary } from '../types/wealth';
import { formatCurrency } from '../utils/advisorEngine';

interface LeaderboardViewProps {
  state: PortfolioState;
  summary: PortfolioSummary;
  onUpdateProfile: (profile: {
    name: string;
    bio: string;
    homeRegionId: MapRegionId;
  }) => void;
  onStartNewLife: (config: {
    name: string;
    bio: string;
    regionId: MapRegionId;
    startingCash: number;
    starterGoalTitle: string;
  }) => void;
}

interface RankedEntry {
  id: string;
  isPlayer: boolean;
  name: string;
  city: string;
  strategyLabel: string;
  bio: string;
  awards: string[];
  stockAndCash: number;
  propertyValue: number;
  businessEquity: number;
  totalWealth: number;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  state,
  summary,
  onUpdateProfile,
  onStartNewLife,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(state.playerName || 'You (Investor)');
  const [bioInput, setBioInput] = useState(state.playerBio || '');
  const [homeRegionInput, setHomeRegionInput] = useState<MapRegionId>(
    state.homeRegionId ?? DEFAULT_REGION_ID
  );

  // "Start New Life" Modal State
  const [newLifeModalOpen, setNewLifeModalOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [draftRegion, setDraftRegion] = useState<MapRegionId>('oklahoma-city');
  const [draftCash, setDraftCash] = useState(92000);
  const [draftGoalTitle, setDraftGoalTitle] = useState('Global Portfolio & Business Freedom');

  const itemLocations = state.itemLocations ?? {};
  const earnedIds = state.earnedAwards ?? [];

  const rollRandomOrigin = (excludeName?: string) => {
    const pool = LIFE_ORIGINS.filter((o) => o.name !== excludeName);
    const picked = pool[Math.floor(Math.random() * pool.length)] ?? LIFE_ORIGINS[0];
    setDraftName(picked.name);
    setDraftBio(picked.bio);
    setDraftRegion(picked.regionId);
    setDraftCash(picked.startingCash);
    setDraftGoalTitle(picked.starterGoalTitle);
  };

  const openNewLifeModal = () => {
    rollRandomOrigin(state.playerName);
    setNewLifeModalOpen(true);
  };

  const playerBreakdown = useMemo(() => {
    const ownedPhysical = STORE_ITEMS.filter(
      (i) =>
        state.purchasedItemIds.includes(i.id) &&
        (i.category === 'Car' || i.category === 'Home' || i.category === 'Lifestyle')
    );

    const propertyValue = ownedPhysical.reduce((sum, item) => {
      const region = getMapRegion(itemLocations[item.id] ?? state.homeRegionId ?? DEFAULT_REGION_ID);
      return sum + Math.round(item.price * (1 + region.propertyBonusPercent / 100));
    }, 0);

    const businessEquity = (state.businesses ?? []).reduce((sum, biz) => {
      const econ = computeBusinessEconomics(biz, state.activeEvent);
      return sum + econ.sellValuation;
    }, 0);

    const primaryBiz = (state.businesses ?? [])[0];
    const city = primaryBiz
      ? getMapRegion(primaryBiz.regionId).name
      : ownedPhysical.length > 0
        ? getMapRegion(itemLocations[ownedPhysical[0].id] ?? state.homeRegionId ?? DEFAULT_REGION_ID).name
        : getMapRegion(state.homeRegionId ?? DEFAULT_REGION_ID).name;

    const totalWealth = Math.round(summary.totalNetWorth + propertyValue + businessEquity);

    return {
      stockAndCash: Math.round(summary.totalNetWorth),
      propertyValue,
      businessEquity,
      totalWealth,
      city,
    };
  }, [
    state.purchasedItemIds,
    state.businesses,
    state.activeEvent,
    state.homeRegionId,
    summary.totalNetWorth,
    itemLocations,
  ]);

  const playerAwardTitles = useMemo(
    () =>
      AWARD_CATALOG.filter((a) => earnedIds.includes(a.id)).map((a) => a.title),
    [earnedIds]
  );

  const rankedList = useMemo(() => {
    const days = Math.max(0, state.marketDayOffset);

    const rivalRows: RankedEntry[] = LEADERBOARD_RIVALS.map((rival) => {
      const growthFactor = Math.pow(1 + rival.dailyGrowthRate, days);
      const stockAndCash = Math.round(rival.baseStockCash * growthFactor);
      const propertyValue = Math.round(
        rival.baseProperties * (1 + Math.min(0.35, days * 0.00018))
      );
      const businessEquity = Math.round(rival.baseBusinessEquity * growthFactor);
      return {
        id: rival.id,
        isPlayer: false,
        name: rival.name,
        city: rival.city,
        strategyLabel: rival.strategyLabel,
        bio: rival.bio,
        awards: rival.awards,
        stockAndCash,
        propertyValue,
        businessEquity,
        totalWealth: stockAndCash + propertyValue + businessEquity,
      };
    });

    const playerRow: RankedEntry = {
      id: 'player-self',
      isPlayer: true,
      name: state.playerName || 'You (Investor)',
      city: playerBreakdown.city,
      strategyLabel:
        (state.businesses ?? []).length > 0
          ? `${summary.riskProfileLabel} · ${(state.businesses ?? []).length} Business${(state.businesses ?? []).length > 1 ? 'es' : ''}`
          : summary.riskProfileLabel,
      bio:
        state.playerBio ||
        'Disciplined builder compounding S&P 500 index funds, dividend stocks, and global ventures.',
      awards: playerAwardTitles,
      stockAndCash: playerBreakdown.stockAndCash,
      propertyValue: playerBreakdown.propertyValue,
      businessEquity: playerBreakdown.businessEquity,
      totalWealth: playerBreakdown.totalWealth,
    };

    return [...rivalRows, playerRow].sort((a, b) => b.totalWealth - a.totalWealth);
  }, [
    state.marketDayOffset,
    state.playerName,
    state.playerBio,
    state.businesses,
    summary.riskProfileLabel,
    playerBreakdown,
    playerAwardTitles,
  ]);

  const playerRank = rankedList.findIndex((r) => r.isPlayer) + 1;
  const richest = rankedList[0];
  const personAbove = playerRank > 1 ? rankedList[playerRank - 2] : null;
  const gapToNext = personAbove
    ? Math.max(0, personAbove.totalWealth - playerBreakdown.totalWealth)
    : 0;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: nameInput.trim() || 'You (Investor)',
      bio:
        bioInput.trim() ||
        'Disciplined builder compounding S&P 500 index funds, dividend stocks, and global ventures.',
      homeRegionId: homeRegionInput,
    });
    setEditingProfile(false);
  };

  const handleConfirmNewLife = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewLife({
      name: draftName.trim() || 'New Investor',
      bio:
        draftBio.trim() ||
        'Fresh start building global wealth across equities, real estate, and local ventures.',
      regionId: draftRegion,
      startingCash: draftCash,
      starterGoalTitle: draftGoalTitle,
    });
    setNewLifeModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Player Standing KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Your Global Rank</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
            <span>
              #{playerRank} of {rankedList.length}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Life #{state.lifeNumber ?? 1} · Top spots earn cash trophies
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Your Total Wealth</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(playerBreakdown.totalWealth, 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Stocks + cash + map assets + businesses
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Next Rank Target</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {personAbove ? formatCurrency(gapToNext, 0) : 'You Are #1'}
          </div>
          <div className="mt-1 text-xs text-slate-500 truncate">
            {personAbove
              ? `Behind #${playerRank - 1} ${personAbove.name}`
              : 'Reigning #1 World Wealth Champion'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Awards Unlocked</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {earnedIds.length} / {AWARD_CATALOG.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 truncate">
            #1 Leader: {richest?.name}
          </div>
        </div>
      </section>

      {/* Your Persona Bio & Start New Life */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-emerald-700">
                Life #{state.lifeNumber ?? 1}
              </span>
              <span aria-hidden="true">·</span>
              <span>Home Base: {getMapRegion(state.homeRegionId ?? DEFAULT_REGION_ID).name}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {state.playerName || 'You (Investor)'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {state.playerBio}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNameInput(state.playerName || 'You (Investor)');
                setBioInput(state.playerBio || '');
                setHomeRegionInput(state.homeRegionId ?? DEFAULT_REGION_ID);
                setEditingProfile((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Customize Name &amp; Bio</span>
            </button>
            <button
              type="button"
              onClick={openNewLifeModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Start a New Life</span>
            </button>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-3">
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={32}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="profile-home" className="block text-xs font-medium text-slate-700 mb-1">
                Home City
              </label>
              <select
                id="profile-home"
                value={homeRegionInput}
                onChange={(e) => setHomeRegionInput(e.target.value as MapRegionId)}
                className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {MAP_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-700 mb-1">
                Personal Bio
              </label>
              <input
                id="profile-bio"
                type="text"
                maxLength={140}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 h-9 inline-flex items-center justify-center gap-1 px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save</span>
              </button>
            </div>
          </form>
        )}

        {/* Leaderboard Awards Catalog */}
        <div className="pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Leaderboard Awards &amp; Cash Trophies
            </h3>
            <span className="text-xs text-slate-500">
              Unlocking an award immediately deposits its cash prize
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {AWARD_CATALOG.map((award) => {
              const unlocked = earnedIds.includes(award.id);
              return (
                <div
                  key={award.id}
                  className={`p-3 rounded-lg border text-xs ${
                    unlocked
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      {unlocked ? (
                        <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{award.title}</span>
                    </span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                      +{formatCurrency(award.bonusCash, 0)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                    {award.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ranked Wealth Table (With Bios & Awards) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            International Wealth Leaderboard (Richest First)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every investor’s biography, global hub, earned awards, and total combined fortune
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-6 w-16">Rank</th>
                <th className="py-3 px-4">Investor, Bio &amp; Awards</th>
                <th className="py-3 px-4 text-right">Stocks &amp; Cash</th>
                <th className="py-3 px-4 text-right">Homes &amp; Garage</th>
                <th className="py-3 px-4 text-right">Businesses</th>
                <th className="py-3 px-6 text-right">Total Wealth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {rankedList.map((row, idx) => {
                const rank = idx + 1;
                return (
                  <tr
                    key={row.id}
                    className={
                      row.isPlayer
                        ? 'bg-emerald-50/80'
                        : 'hover:bg-slate-50/70 transition-colors'
                    }
                  >
                    <td className="py-4 px-6 align-top font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        {rank === 1 && (
                          <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                        )}
                        <span>#{rank}</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 align-top max-w-md">
                      <div className="font-semibold text-slate-900">
                        {row.name}
                        {row.isPlayer && (
                          <span className="ml-2 text-xs font-medium text-emerald-700">
                            (You · Life #{state.lifeNumber ?? 1})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {row.city}
                        <span aria-hidden="true"> · </span>
                        <span>{row.strategyLabel}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {row.bio}
                      </p>
                      {row.awards.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-amber-700">
                          {row.awards.map((awardTitle) => (
                            <span key={awardTitle} className="inline-flex items-center gap-1">
                              <Award className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />
                              <span>{awardTitle}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 align-top text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.stockAndCash, 0)}
                    </td>
                    <td className="py-4 px-4 align-top text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.propertyValue, 0)}
                    </td>
                    <td className="py-4 px-4 align-top text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.businessEquity, 0)}
                    </td>
                    <td className="py-4 px-6 align-top text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.totalWealth, 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Start a New Life Dialog */}
      {newLifeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-life-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 id="new-life-title" className="text-base font-semibold text-slate-900">
                  Start a New Life (Life #{(state.lifeNumber ?? 1) + 1})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  You’ve been assigned a new identity and starting capital. Customize anything below before beginning fresh.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewLifeModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Close new life dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmNewLife} className="space-y-4">
              <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs">
                <div>
                  <span className="text-emerald-900 font-medium">Assigned Starting Cash: </span>
                  <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                    {formatCurrency(draftCash, 0)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => rollRandomOrigin(draftName)}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Assign Another Person</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="nl-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Assigned Name (Editable)
                  </label>
                  <input
                    id="nl-name"
                    type="text"
                    required
                    maxLength={32}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="nl-region" className="block text-xs font-medium text-slate-700 mb-1">
                    Home City on World Map
                  </label>
                  <select
                    id="nl-region"
                    value={draftRegion}
                    onChange={(e) => setDraftRegion(e.target.value as MapRegionId)}
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {MAP_REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="nl-bio" className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Life Bio (Customize freely)
                </label>
                <textarea
                  id="nl-bio"
                  rows={3}
                  required
                  maxLength={180}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="w-full p-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewLifeModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Begin Life #{(state.lifeNumber ?? 1) + 1}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
