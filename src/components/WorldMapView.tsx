import React, { useMemo, useState } from 'react';
import { MapPin, Building2, Home, Car, ArrowRightLeft, Globe } from 'lucide-react';
import { DEFAULT_REGION_ID, MAP_REGIONS, getMapRegion } from '../data/mapRegions';
import { STORE_ITEMS } from '../data/storeItems';
import { computeBusinessEconomics } from '../data/businessData';
import { MapContinent, MapRegionId, PortfolioState } from '../types/wealth';
import { formatCurrency, formatSignedCurrency } from '../utils/advisorEngine';

interface WorldMapViewProps {
  state: PortfolioState;
  onPlaceProperty: (itemId: string, regionId: MapRegionId) => void;
  onRelocateBusiness: (businessId: string, regionId: MapRegionId) => void;
  onNavigateShop: () => void;
  onNavigateBusinesses: () => void;
}

const CONTINENT_PATHS = [
  // North America
  'M 22 18 L 95 14 L 176 25 L 211 42 L 206 60 L 243 81 L 254 53 L 287 46 L 311 81 L 297 103 L 273 113 L 260 124 L 257 142 L 241 159 L 243 177 L 238 170 L 227 159 L 216 163 L 197 166 L 197 188 L 206 202 L 224 191 L 222 209 L 233 219 L 249 234 L 235 237 L 211 216 L 181 202 L 170 180 L 151 156 L 162 184 L 143 152 L 130 134 L 124 117 L 122 96 L 100 67 L 59 53 L 24 71 L 11 42 Z',
  // Greenland
  'M 308 8 L 395 4 L 400 24 L 341 53 L 319 35 Z',
  // South America
  'M 257 226 L 292 230 L 316 244 L 330 269 L 365 283 L 357 311 L 346 347 L 330 354 L 316 386 L 287 414 L 276 452 L 265 454 L 260 421 L 265 382 L 268 329 L 241 283 L 249 258 L 251 237 Z',
  // Europe
  'M 435 138 L 435 113 L 454 113 L 449 96 L 465 85 L 481 74 L 484 64 L 495 71 L 508 57 L 517 39 L 508 21 L 535 14 L 573 25 L 622 25 L 622 71 L 568 99 L 552 106 L 538 117 L 530 124 L 519 134 L 511 124 L 498 106 L 508 124 L 500 131 L 484 110 L 465 120 L 454 134 Z',
  // Great Britain & Ireland
  'M 443 60 L 454 60 L 462 78 L 446 88 L 446 74 Z',
  // Africa
  'M 443 142 L 487 134 L 500 152 L 546 156 L 560 188 L 579 223 L 598 226 L 581 258 L 568 301 L 552 354 L 527 386 L 508 386 L 498 343 L 495 294 L 484 251 L 462 248 L 438 248 L 414 212 L 419 177 Z',
  // Madagascar
  'M 592 308 L 595 322 L 587 354 L 579 350 L 584 318 Z',
  // Asia
  'M 622 25 L 690 11 L 771 7 L 852 18 L 930 32 L 906 53 L 838 74 L 825 110 L 806 131 L 800 142 L 790 124 L 784 142 L 790 159 L 768 188 L 746 195 L 754 223 L 744 234 L 730 219 L 738 258 L 725 241 L 722 209 L 706 188 L 679 209 L 668 237 L 654 195 L 638 177 L 611 173 L 619 188 L 581 219 L 565 188 L 552 156 L 557 138 L 533 131 L 538 120 L 571 117 L 590 103 L 622 71 Z',
  // Japan
  'M 849 110 L 841 120 L 838 142 L 814 152 L 819 142 L 836 131 Z',
  // Sumatra & Java
  'M 719 248 L 744 283 L 768 294 L 746 287 L 736 262 Z',
  // Borneo
  'M 776 244 L 779 262 L 771 276 L 757 262 Z',
  // Australia
  'M 814 308 L 827 308 L 827 318 L 844 308 L 865 343 L 871 382 L 860 400 L 841 400 L 819 379 L 771 386 L 768 347 L 795 318 Z',
  // New Zealand
  'M 928 389 L 941 403 L 914 428 L 925 414 Z',
];

const TRADE_ROUTES: [MapRegionId, MapRegionId][] = [
  ['silicon-valley', 'tokyo'],
  ['silicon-valley', 'oklahoma-city'],
  ['oklahoma-city', 'arkansas'],
  ['oklahoma-city', 'austin'],
  ['arkansas', 'new-york'],
  ['austin', 'sao-paulo'],
  ['new-york', 'london'],
  ['london', 'zurich'],
  ['london', 'lagos'],
  ['zurich', 'dubai'],
  ['dubai', 'singapore'],
  ['singapore', 'tokyo'],
  ['singapore', 'sydney'],
];

const CONTINENT_FILTERS: ('All' | MapContinent)[] = [
  'All',
  'North America',
  'Europe',
  'Asia-Pacific',
  'Africa & Middle East',
  'South America',
];

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  state,
  onPlaceProperty,
  onRelocateBusiness,
  onNavigateShop,
  onNavigateBusinesses,
}) => {
  const [selectedRegionId, setSelectedRegionId] = useState<MapRegionId>('silicon-valley');
  const [continentFilter, setContinentFilter] = useState<'All' | MapContinent>('All');
  const selectedRegion = getMapRegion(selectedRegionId);

  const regionLookup = useMemo(
    () => new Map(MAP_REGIONS.map((r) => [r.id, r])),
    []
  );

  const ownedPhysicalItems = useMemo(
    () =>
      STORE_ITEMS.filter(
        (i) =>
          state.purchasedItemIds.includes(i.id) &&
          (i.category === 'Car' || i.category === 'Home' || i.category === 'Lifestyle')
      ),
    [state.purchasedItemIds]
  );

  const businesses = state.businesses ?? [];
  const itemLocations = state.itemLocations ?? {};

  const totalLocationPropertyBonus = useMemo(() => {
    return ownedPhysicalItems.reduce((sum, item) => {
      const reg = getMapRegion(itemLocations[item.id] ?? DEFAULT_REGION_ID);
      return sum + Math.round((item.price * reg.propertyBonusPercent) / 100);
    }, 0);
  }, [ownedPhysicalItems, itemLocations]);

  const businessesInSelectedRegion = useMemo(
    () => businesses.filter((b) => getMapRegion(b.regionId).id === selectedRegion.id),
    [businesses, selectedRegion.id]
  );

  const propertiesInSelectedRegion = useMemo(
    () =>
      ownedPhysicalItems.filter(
        (item) => getMapRegion(itemLocations[item.id] ?? DEFAULT_REGION_ID).id === selectedRegion.id
      ),
    [ownedPhysicalItems, itemLocations, selectedRegion.id]
  );

  const filteredQuickRegions = useMemo(
    () =>
      continentFilter === 'All'
        ? MAP_REGIONS
        : MAP_REGIONS.filter((r) => r.continent === continentFilter),
    [continentFilter]
  );

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Global Businesses</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {businesses.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Placed across {MAP_REGIONS.length} international cities
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Placed Homes &amp; Vehicles</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {ownedPhysicalItems.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Assign any global hub to boost property value
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">International Prestige Bonus</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            +{formatCurrency(totalLocationPropertyBonus, 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Added global estate &amp; garage appreciation
          </div>
        </div>
      </section>

      {/* Interactive International SVG World Map + Regional Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>International Wealth &amp; Business Map</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any global city hub to compare regional tax/rent multipliers and place your businesses, homes, or cars worldwide
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 font-medium">
              Selected: {selectedRegion.name}
            </span>
          </div>

          <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-[#edf3f8]">
            <svg
              viewBox="0 0 960 460"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Interactive international world map of global business and real estate hubs"
            >
              <defs>
                <pattern id="world-graticule" width="60" height="46" patternUnits="userSpaceOnUse">
                  <path
                    d="M 60 0 L 0 0 0 46"
                    fill="none"
                    stroke="#dbe6ef"
                    strokeWidth="0.7"
                  />
                </pattern>
              </defs>

              {/* Ocean & Latitude/Longitude Grid */}
              <rect width="960" height="460" fill="url(#world-graticule)" />
              {/* Equator reference line */}
              <line
                x1="0"
                y1="265"
                x2="960"
                y2="265"
                stroke="#cbd5e1"
                strokeWidth="0.8"
                strokeDasharray="6 6"
              />

              {/* Global Landmasses */}
              <g fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" strokeLinejoin="round">
                {CONTINENT_PATHS.map((d, idx) => (
                  <path key={idx} d={d} />
                ))}
              </g>

              {/* International Air & Maritime Trade Routes */}
              <g stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="4 4" opacity="0.55">
                {TRADE_ROUTES.map(([fromId, toId]) => {
                  const a = regionLookup.get(fromId);
                  const b = regionLookup.get(toId);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={`${fromId}-${toId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                    />
                  );
                })}
              </g>

              {/* Clickable Global City Hubs */}
              {MAP_REGIONS.map((region) => {
                const isSelected = region.id === selectedRegion.id;
                const bizCount = businesses.filter(
                  (b) => getMapRegion(b.regionId).id === region.id
                ).length;
                const propCount = ownedPhysicalItems.filter(
                  (i) => getMapRegion(itemLocations[i.id] ?? DEFAULT_REGION_ID).id === region.id
                ).length;
                const totalPlaced = bizCount + propCount;

                const labelDx = region.labelDx ?? 0;
                const labelDy = region.labelDy ?? 20;
                const labelText = `${region.shortLabel} (${region.stateCode})`;
                const labelWidth = Math.max(82, labelText.length * 6.4 + 14);

                return (
                  <g
                    key={region.id}
                    transform={`translate(${region.x}, ${region.y})`}
                    onClick={() => setSelectedRegionId(region.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle r="20" fill="#047857" opacity="0.18" />
                    )}
                    <circle
                      r={isSelected ? 10 : 7.5}
                      fill={isSelected ? '#047857' : totalPlaced > 0 ? '#0f172a' : '#ffffff'}
                      stroke={isSelected ? '#064e3b' : '#047857'}
                      strokeWidth="2.2"
                    />
                    {totalPlaced > 0 && (
                      <text
                        y="3.2"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {totalPlaced}
                      </text>
                    )}

                    {/* Staggered city label tag */}
                    <g transform={`translate(${labelDx}, ${labelDy})`}>
                      <rect
                        x={-labelWidth / 2}
                        y="-8.5"
                        width={labelWidth}
                        height="17"
                        rx="4"
                        fill={isSelected ? '#0f172a' : '#ffffff'}
                        stroke={isSelected ? '#0f172a' : '#cbd5e1'}
                        strokeWidth="1"
                      />
                      <text
                        y="3"
                        textAnchor="middle"
                        fill={isSelected ? '#ffffff' : '#1e293b'}
                        fontSize="9.8"
                        fontWeight="600"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {labelText}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Continent Filter + Hub Grid */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {CONTINENT_FILTERS.map((cont) => (
                <button
                  key={cont}
                  type="button"
                  onClick={() => setContinentFilter(cont)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    continentFilter === cont
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cont}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-xs">
              {filteredQuickRegions.map((reg) => {
                const active = reg.id === selectedRegion.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setSelectedRegionId(reg.id)}
                    className={`p-2.5 text-left border rounded-lg transition-colors ${
                      active
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-semibold truncate">
                      {reg.shortLabel}, {reg.stateCode}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      Rent {reg.overheadMultiplier.toFixed(2)}x · +{reg.propertyBonusPercent}% homes
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Panel: Selected City Economy + Placed Assets */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="border-b border-slate-200 pb-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{selectedRegion.continent} · {selectedRegion.tagline}</span>
            </div>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">{selectedRegion.name}</h3>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {selectedRegion.description}
            </p>
          </div>

          {/* Sector Multipliers */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-900">
              Local Economic Multipliers
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                <div className="text-slate-500">Rent &amp; Payroll Cost</div>
                <div
                  className={`mt-0.5 font-mono font-semibold tabular-nums ${
                    selectedRegion.overheadMultiplier <= 1
                      ? 'text-emerald-700'
                      : selectedRegion.overheadMultiplier >= 1.3
                        ? 'text-amber-700'
                        : 'text-slate-900'
                  }`}
                >
                  {selectedRegion.overheadMultiplier.toFixed(2)}x
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                <div className="text-slate-500">Home Value Bonus</div>
                <div className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
                  +{selectedRegion.propertyBonusPercent}% prestige
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg text-xs">
              {(
                [
                  { label: 'Tech / SaaS', key: 'Technology' },
                  { label: 'Consumer / Retail', key: 'Consumer' },
                  { label: 'Logistics / Freight', key: 'Industrials' },
                  { label: 'Healthcare / Fitness', key: 'Healthcare' },
                  { label: 'Solar / Energy', key: 'Energy' },
                ] as const
              ).map((row) => {
                const mult = selectedRegion.sectorMultipliers[row.key] ?? 1.0;
                return (
                  <div key={row.key} className="px-3 py-2 flex items-center justify-between">
                    <span className="text-slate-700">{row.label}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        mult >= 1.2
                          ? 'text-emerald-700'
                          : mult < 1
                            ? 'text-red-700'
                            : 'text-slate-900'
                      }`}
                    >
                      {mult.toFixed(2)}x sales
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assets Placed in Selected City */}
          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900">
              In {selectedRegion.shortLabel} Right Now ({businessesInSelectedRegion.length + propertiesInSelectedRegion.length})
            </div>

            {businessesInSelectedRegion.length === 0 && propertiesInSelectedRegion.length === 0 ? (
              <p className="text-xs text-slate-500">
                No businesses or properties placed in {selectedRegion.shortLabel} yet. Place one below!
              </p>
            ) : (
              <div className="space-y-2">
                {businessesInSelectedRegion.map((b) => {
                  const econ = computeBusinessEconomics(b, state.activeEvent);
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 p-2.5 bg-emerald-50/50 border border-emerald-200 rounded-lg text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{b.name}</div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          {formatSignedCurrency(econ.dailyNetProfit)}/day
                        </div>
                      </div>
                      <Building2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    </div>
                  );
                })}
                {propertiesInSelectedRegion.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{item.name}</div>
                      <div className="text-emerald-700 font-mono tabular-nums">
                        +{selectedRegion.propertyBonusPercent}% (+
                        {formatCurrency((item.price * selectedRegion.propertyBonusPercent) / 100, 0)})
                      </div>
                    </div>
                    {item.category === 'Car' ? (
                      <Car className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    ) : (
                      <Home className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Place / Relocate Manager */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Place &amp; Relocate Global Assets
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Expand tech studios to Silicon Valley or Tokyo, route shipping hubs through Singapore or low-rent Arkansas, or park villas in Dubai, Zurich, and London
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onNavigateBusinesses}
              className="font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0"
            >
              Start a Business
            </button>
            <button
              type="button"
              onClick={onNavigateShop}
              className="font-semibold text-slate-700 hover:underline whitespace-nowrap shrink-0"
            >
              Visit Shop &amp; Garage
            </button>
          </div>
        </div>

        {businesses.length === 0 && ownedPhysicalItems.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Buy a car or home in Shop &amp; Garage, or launch a business in Businesses, then place it anywhere on the global map.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {businesses.map((biz) => {
              const currentReg = getMapRegion(biz.regionId ?? DEFAULT_REGION_ID);
              const econ = computeBusinessEconomics(biz, state.activeEvent);
              const alreadyHere = currentReg.id === selectedRegion.id;

              return (
                <div
                  key={biz.id}
                  className="p-4 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">
                      Business · {biz.sector} · Currently in {currentReg.shortLabel}, {currentReg.stateCode}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">{biz.name}</div>
                    <div className="text-xs font-mono text-emerald-700 tabular-nums mt-0.5">
                      {formatSignedCurrency(econ.dailyNetProfit)}/day ({econ.regionRevMultiplier.toFixed(2)}x sales / {econ.regionCostMultiplier.toFixed(2)}x rent)
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={alreadyHere}
                    onClick={() => onRelocateBusiness(biz.id, selectedRegion.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      alreadyHere
                        ? 'bg-emerald-50 text-emerald-800 cursor-default'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {alreadyHere
                        ? `In ${selectedRegion.shortLabel}`
                        : `Move to ${selectedRegion.shortLabel}`}
                    </span>
                  </button>
                </div>
              );
            })}

            {ownedPhysicalItems.map((item) => {
              const currentReg = getMapRegion(itemLocations[item.id] ?? DEFAULT_REGION_ID);
              const alreadyHere = currentReg.id === selectedRegion.id;

              return (
                <div
                  key={item.id}
                  className="p-4 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">
                      {item.category} · Placed in {currentReg.shortLabel}, {currentReg.stateCode} (+{currentReg.propertyBonusPercent}%)
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">
                      Base {formatCurrency(item.price, 0)} · Bonus +
                      {formatCurrency((item.price * currentReg.propertyBonusPercent) / 100, 0)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={alreadyHere}
                    onClick={() => onPlaceProperty(item.id, selectedRegion.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      alreadyHere
                        ? 'bg-emerald-50 text-emerald-800 cursor-default'
                        : 'bg-emerald-700 text-white hover:bg-emerald-800'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {alreadyHere
                        ? `In ${selectedRegion.shortLabel}`
                        : `Place in ${selectedRegion.shortLabel}`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
