import { MapRegion, MapRegionId } from '../types/wealth';

export const MAP_REGIONS: MapRegion[] = [
  {
    id: 'silicon-valley',
    name: 'Silicon Valley, USA',
    shortLabel: 'Silicon Valley',
    stateCode: 'US',
    continent: 'North America',
    x: 130,
    y: 133,
    labelDx: -38,
    labelDy: 20,
    tagline: 'Global AI & software capital · High sales, high rent',
    description:
      'Tech startups and clean-energy companies earn massive revenue premiums here, though commercial leases and engineering payroll cost 45% more.',
    overheadMultiplier: 1.45,
    propertyBonusPercent: 18,
    sectorMultipliers: {
      Technology: 1.55,
      Energy: 1.28,
      Healthcare: 1.2,
      Consumer: 1.15,
      Industrials: 0.92,
    },
  },
  {
    id: 'oklahoma-city',
    name: 'Oklahoma City, USA',
    shortLabel: 'Oklahoma City',
    stateCode: 'US',
    continent: 'North America',
    x: 186,
    y: 138,
    labelDx: -46,
    labelDy: -19,
    tagline: 'Heartland energy, wind & aerospace · Low overhead',
    description:
      'Affordable I-35/I-40 crossroads keep leases and payroll 28% below average while energy, wind power, and logistics businesses thrive.',
    overheadMultiplier: 0.72,
    propertyBonusPercent: 8,
    sectorMultipliers: {
      Energy: 1.44,
      Industrials: 1.28,
      Consumer: 1.12,
      Healthcare: 1.08,
      Technology: 0.94,
    },
  },
  {
    id: 'arkansas',
    name: 'Northwest Arkansas, USA',
    shortLabel: 'Arkansas',
    stateCode: 'US',
    continent: 'North America',
    x: 215,
    y: 134,
    labelDx: 44,
    labelDy: -19,
    tagline: 'Supply-chain heartland · Ultra-low overhead',
    description:
      'US retail logistics corridor keeps rent and payroll 32% lower than average—great for delivery fleets and retail, softer for elite SaaS.',
    overheadMultiplier: 0.68,
    propertyBonusPercent: 4,
    sectorMultipliers: {
      Industrials: 1.32,
      Consumer: 1.16,
      Healthcare: 1.0,
      Energy: 0.96,
      Technology: 0.78,
    },
  },
  {
    id: 'austin',
    name: 'Austin, USA',
    shortLabel: 'Austin',
    stateCode: 'US',
    continent: 'North America',
    x: 194,
    y: 165,
    labelDx: -22,
    labelDy: 21,
    tagline: 'Fast-growing Sunbelt hub · Balanced margins',
    description:
      'Growing tech and solar talent paired with moderate operating overhead creates strong net profit margins across startups.',
    overheadMultiplier: 0.94,
    propertyBonusPercent: 10,
    sectorMultipliers: {
      Technology: 1.32,
      Energy: 1.28,
      Industrials: 1.2,
      Consumer: 1.14,
      Healthcare: 1.1,
    },
  },
  {
    id: 'new-york',
    name: 'New York City, USA',
    shortLabel: 'New York',
    stateCode: 'US',
    continent: 'North America',
    x: 262,
    y: 121,
    labelDx: 48,
    labelDy: 12,
    tagline: 'Wall Street & retail flagship · High prestige',
    description:
      'Massive consumer foot traffic and flagship penthouse real estate appreciation, balanced by 1.50x Manhattan overhead costs.',
    overheadMultiplier: 1.5,
    propertyBonusPercent: 22,
    sectorMultipliers: {
      Consumer: 1.44,
      Healthcare: 1.38,
      Technology: 1.36,
      Energy: 1.05,
      Industrials: 0.9,
    },
  },
  {
    id: 'sao-paulo',
    name: 'São Paulo, Brazil',
    shortLabel: 'São Paulo',
    stateCode: 'BR',
    continent: 'South America',
    x: 334,
    y: 349,
    labelDx: 0,
    labelDy: 21,
    tagline: 'South American powerhouse · Low-cost scale',
    description:
      'South America’s largest commercial metropolis pairs affordable staffing and warehouse costs (0.80x) with strong consumer and energy demand.',
    overheadMultiplier: 0.8,
    propertyBonusPercent: 9,
    sectorMultipliers: {
      Industrials: 1.26,
      Consumer: 1.24,
      Energy: 1.22,
      Technology: 1.08,
      Healthcare: 1.1,
    },
  },
  {
    id: 'london',
    name: 'London, UK',
    shortLabel: 'London',
    stateCode: 'UK',
    continent: 'Europe',
    x: 452,
    y: 78,
    labelDx: -28,
    labelDy: -19,
    tagline: 'European finance & luxury capital · Elite prestige',
    description:
      'Global consumer spending, fintech talent, and +24% historic property prestige—balanced by steep central London leases.',
    overheadMultiplier: 1.42,
    propertyBonusPercent: 24,
    sectorMultipliers: {
      Consumer: 1.38,
      Technology: 1.34,
      Healthcare: 1.28,
      Energy: 1.12,
      Industrials: 0.96,
    },
  },
  {
    id: 'zurich',
    name: 'Zurich, Switzerland',
    shortLabel: 'Zurich',
    stateCode: 'CH',
    continent: 'Europe',
    x: 486,
    y: 100,
    labelDx: 34,
    labelDy: 18,
    tagline: 'Alpine wealth & biotech · Top real estate value',
    description:
      'Home to Europe’s highest real estate prestige (+25%), world-leading healthcare/biotech, and clean-energy engineering.',
    overheadMultiplier: 1.38,
    propertyBonusPercent: 25,
    sectorMultipliers: {
      Healthcare: 1.38,
      Energy: 1.3,
      Technology: 1.26,
      Consumer: 1.18,
      Industrials: 1.02,
    },
  },
  {
    id: 'lagos',
    name: 'Lagos, Nigeria',
    shortLabel: 'Lagos',
    stateCode: 'NG',
    continent: 'Africa & Middle East',
    x: 469,
    y: 242,
    labelDx: 0,
    labelDy: 21,
    tagline: 'West Africa trade & fintech · Lowest overhead',
    description:
      'Rapidly expanding mobile commerce and port logistics with ultra-lean 0.64x operating costs for fast cash-flow accumulation.',
    overheadMultiplier: 0.64,
    propertyBonusPercent: 7,
    sectorMultipliers: {
      Consumer: 1.28,
      Industrials: 1.24,
      Energy: 1.22,
      Technology: 1.14,
      Healthcare: 1.04,
    },
  },
  {
    id: 'dubai',
    name: 'Dubai, UAE',
    shortLabel: 'Dubai',
    stateCode: 'AE',
    continent: 'Africa & Middle East',
    x: 609,
    y: 176,
    labelDx: 0,
    labelDy: 21,
    tagline: 'Global luxury crossroads · +26% estate prestige',
    description:
      'International aviation, solar megaprojects, and luxury villa demand boost property values (+26%) with moderate operating overhead.',
    overheadMultiplier: 1.08,
    propertyBonusPercent: 26,
    sectorMultipliers: {
      Energy: 1.42,
      Consumer: 1.34,
      Industrials: 1.26,
      Technology: 1.2,
      Healthcare: 1.16,
    },
  },
  {
    id: 'singapore',
    name: 'Singapore',
    shortLabel: 'Singapore',
    stateCode: 'SG',
    continent: 'Asia-Pacific',
    x: 740,
    y: 261,
    labelDx: 0,
    labelDy: 21,
    tagline: 'Asia-Pacific shipping & fintech port',
    description:
      'World’s busiest transshipment port and Asia wealth hub—supercharging logistics fleets, software studios, and luxury estates.',
    overheadMultiplier: 1.28,
    propertyBonusPercent: 21,
    sectorMultipliers: {
      Industrials: 1.44,
      Technology: 1.38,
      Consumer: 1.28,
      Healthcare: 1.22,
      Energy: 1.14,
    },
  },
  {
    id: 'tokyo',
    name: 'Tokyo, Japan',
    shortLabel: 'Tokyo',
    stateCode: 'JP',
    continent: 'Asia-Pacific',
    x: 837,
    y: 139,
    labelDx: 0,
    labelDy: -20,
    tagline: 'Robotics, retail & tech metropolis',
    description:
      'Dense urban customer traffic and world-class precision engineering drive strong sales for tech, retail coffee, and industrial hubs.',
    overheadMultiplier: 1.26,
    propertyBonusPercent: 19,
    sectorMultipliers: {
      Technology: 1.44,
      Industrials: 1.36,
      Consumer: 1.32,
      Healthcare: 1.24,
      Energy: 1.12,
    },
  },
  {
    id: 'sydney',
    name: 'Sydney, Australia',
    shortLabel: 'Sydney',
    stateCode: 'AU',
    continent: 'Asia-Pacific',
    x: 869,
    y: 385,
    labelDx: -12,
    labelDy: 21,
    tagline: 'Pacific solar, wellness & harbor prestige',
    description:
      'Sun-drenched harbor city favoring clean solar grids, boutique fitness clubs, and +20% coastal real estate appreciation.',
    overheadMultiplier: 1.16,
    propertyBonusPercent: 20,
    sectorMultipliers: {
      Energy: 1.34,
      Healthcare: 1.3,
      Consumer: 1.22,
      Technology: 1.16,
      Industrials: 1.06,
    },
  },
];

export const DEFAULT_REGION_ID: MapRegionId = 'austin';

const LEGACY_REGION_FALLBACK: Record<string, MapRegionId> = {
  seattle: 'silicon-valley',
  denver: 'zurich',
  miami: 'dubai',
};

export function getMapRegion(regionId?: MapRegionId | string): MapRegion {
  if (regionId) {
    const mapped = LEGACY_REGION_FALLBACK[regionId] ?? regionId;
    const found = MAP_REGIONS.find((r) => r.id === mapped);
    if (found) return found;
  }
  return MAP_REGIONS.find((r) => r.id === DEFAULT_REGION_ID) ?? MAP_REGIONS[0];
}

export interface LeaderboardRival {
  id: string;
  name: string;
  city: string;
  strategyLabel: string;
  bio: string;
  awards: string[];
  baseStockCash: number;
  baseProperties: number;
  baseBusinessEquity: number;
  dailyGrowthRate: number;
}

export interface WealthAward {
  id: string;
  title: string;
  description: string;
  bonusCash: number;
}

export const AWARD_CATALOG: WealthAward[] = [
  {
    id: 'award-top-5',
    title: 'Global Top 5 Investor',
    description: 'Break into the Top 5 richest leaders on the global leaderboard.',
    bonusCash: 5000,
  },
  {
    id: 'award-podium',
    title: 'Top 3 World Podium',
    description: 'Climb into the Top 3 global wealth rankings.',
    bonusCash: 10000,
  },
  {
    id: 'award-rank-1',
    title: '#1 World Wealth Champion',
    description: 'Hold the #1 spot at the very top of the international leaderboard.',
    bonusCash: 25000,
  },
  {
    id: 'award-global-mogul',
    title: 'Multi-Continent Operator',
    description: 'Operate businesses or properties across 2+ international hubs simultaneously.',
    bonusCash: 4000,
  },
  {
    id: 'award-half-million',
    title: 'Half-Million Milestone',
    description: 'Grow combined net worth (stocks, cash, businesses & real estate) past $500,000.',
    bonusCash: 7500,
  },
  {
    id: 'award-millionaire',
    title: 'Millionaire Dynasty',
    description: 'Cross $1,000,000 in total combined wealth.',
    bonusCash: 15000,
  },
  {
    id: 'award-new-life',
    title: 'Multi-Life Legend',
    description: 'Start a fresh New Life with a custom persona and rebuild your fortune.',
    bonusCash: 2500,
  },
];

export interface LifeOriginPreset {
  id: string;
  name: string;
  regionId: MapRegionId;
  bio: string;
  startingCash: number;
  starterGoalTitle: string;
}

export const LIFE_ORIGINS: LifeOriginPreset[] = [
  {
    id: 'origin-okc-wind',
    name: 'Wyatt Callahan',
    regionId: 'oklahoma-city',
    bio: 'Former Oklahoma wind-turbine engineer investing grid savings into energy ETFs and heartland logistics.',
    startingCash: 92000,
    starterGoalTitle: 'Independent Energy & Dividend Portfolio',
  },
  {
    id: 'origin-sv-dev',
    name: 'Maya Chen',
    regionId: 'silicon-valley',
    bio: 'Ex-product designer trading high-growth AI stocks while bootstrapping a profitable B2B SaaS studio.',
    startingCash: 86000,
    starterGoalTitle: 'Tech & SaaS Equity Milestone',
  },
  {
    id: 'origin-tokyo-maker',
    name: 'Haruto Sato',
    regionId: 'tokyo',
    bio: 'Tokyo automation specialist compounding robotics shares and specialty coffee shops across the Pacific.',
    startingCash: 96000,
    starterGoalTitle: 'Global Robotics & Café Empire',
  },
  {
    id: 'origin-london-barista',
    name: 'Amelia Bennett',
    regionId: 'london',
    bio: 'Started behind an East London espresso bar before turning daily savings into European real estate.',
    startingCash: 78000,
    starterGoalTitle: 'Debt-Free London Loft & Equities',
  },
  {
    id: 'origin-arkansas-fleet',
    name: 'Jordan Mercer',
    regionId: 'arkansas',
    bio: 'Supply-chain dispatcher maximizing low heartland overhead to scale delivery vans and dividend income.',
    startingCash: 94000,
    starterGoalTitle: 'Low-Cost Cash Flow Fleet',
  },
  {
    id: 'origin-zurich-biotech',
    name: 'Nora Keller',
    regionId: 'zurich',
    bio: 'Zurich clinical researcher balancing defensive healthcare dividends with alpine estate compounding.',
    startingCash: 105000,
    starterGoalTitle: 'Alpine Estate & Biotech Reserve',
  },
  {
    id: 'origin-dubai-solar',
    name: 'Zayd Al-Hashimi',
    regionId: 'dubai',
    bio: 'Renewable micro-grid consultant scaling clean power projects and waterfront luxury assets.',
    startingCash: 110000,
    starterGoalTitle: 'Solar Micro-Grid & Coastal Villa',
  },
  {
    id: 'origin-singapore-port',
    name: 'Wei Ling Tan',
    regionId: 'singapore',
    bio: 'Maritime trade analyst turning cross-border shipping booms and index ETFs into lasting family wealth.',
    startingCash: 102000,
    starterGoalTitle: 'Pacific Port & ETF Compounder',
  },
];

export const LEADERBOARD_RIVALS: LeaderboardRival[] = [
  {
    id: 'rival-1',
    name: 'Elena Vance',
    city: 'Silicon Valley, USA',
    strategyLabel: 'AI Equities & SaaS Studios',
    bio: 'Built an enterprise AI tooling studio after a decade in cloud engineering; reinvests all cash flow into Nasdaq leaders.',
    awards: ['#1 World Wealth Champion', 'Millionaire Dynasty', 'Multi-Continent Operator'],
    baseStockCash: 940000,
    baseProperties: 520000,
    baseBusinessEquity: 410000,
    dailyGrowthRate: 0.00045,
  },
  {
    id: 'rival-2',
    name: 'Kenji Takahashi',
    city: 'Tokyo, Japan',
    strategyLabel: 'Robotics ETFs & Retail Chains',
    bio: 'Former precision manufacturing lead who scaled automated consumer storefronts across Tokyo and Singapore.',
    awards: ['Top 3 World Podium', 'Millionaire Dynasty', 'Multi-Continent Operator'],
    baseStockCash: 820000,
    baseProperties: 435000,
    baseBusinessEquity: 215000,
    dailyGrowthRate: 0.0004,
  },
  {
    id: 'rival-3',
    name: 'Priya Patel',
    city: 'Singapore',
    strategyLabel: 'Asia Logistics & Fintech Hubs',
    bio: 'Port logistics strategist combining last-mile delivery hubs in Asia with broad S&P 500 compounding.',
    awards: ['Top 3 World Podium', 'Millionaire Dynasty'],
    baseStockCash: 495000,
    baseProperties: 225000,
    baseBusinessEquity: 285000,
    dailyGrowthRate: 0.00042,
  },
  {
    id: 'rival-4',
    name: 'Lukas Meyer',
    city: 'Zurich, Switzerland',
    strategyLabel: 'Alpine Estates & Biotech',
    bio: 'Patient value investor focused on Swiss healthcare leaders and heirloom timber chalets.',
    awards: ['Global Top 5 Investor', 'Half-Million Milestone'],
    baseStockCash: 340000,
    baseProperties: 380000,
    baseBusinessEquity: 145000,
    dailyGrowthRate: 0.00035,
  },
  {
    id: 'rival-5',
    name: 'Tariq Al-Mansoor',
    city: 'Dubai, UAE',
    strategyLabel: 'Solar Micro-Grids & Villas',
    bio: 'Utility-scale solar founder pairing clean-energy equities with coastal real estate holdings.',
    awards: ['Global Top 5 Investor', 'Half-Million Milestone'],
    baseStockCash: 255000,
    baseProperties: 260000,
    baseBusinessEquity: 165000,
    dailyGrowthRate: 0.00036,
  },
  {
    id: 'rival-6',
    name: 'Claire Beaumont',
    city: 'London, UK',
    strategyLabel: 'Global Consumer & City Lofts',
    bio: 'Specialty hospitality entrepreneur growing boutique retail brands alongside dividend aristocrats.',
    awards: ['Half-Million Milestone'],
    baseStockCash: 215000,
    baseProperties: 193000,
    baseBusinessEquity: 112000,
    dailyGrowthRate: 0.00032,
  },
  {
    id: 'rival-7',
    name: 'Caleb Brooks',
    city: 'Oklahoma City, USA',
    strategyLabel: 'Low-Rent Energy & Freight Fleets',
    bio: 'Oklahoma City fleet operator keeping lease expenses low while reinvesting daily profits into energy stocks.',
    awards: ['Heartland Operator'],
    baseStockCash: 175000,
    baseProperties: 95000,
    baseBusinessEquity: 145000,
    dailyGrowthRate: 0.00031,
  },
  {
    id: 'rival-8',
    name: 'Mateus Silva',
    city: 'São Paulo, Brazil',
    strategyLabel: 'Industrial Logistics & Energy',
    bio: 'Regional distribution founder growing industrial assets across South America.',
    awards: ['Rising Founder'],
    baseStockCash: 122000,
    baseProperties: 58000,
    baseBusinessEquity: 72000,
    dailyGrowthRate: 0.00028,
  },
  {
    id: 'rival-9',
    name: 'Chloe Wright',
    city: 'Sydney, Australia',
    strategyLabel: 'Balanced ETFs & Wellness Club',
    bio: 'Coastal fitness studio owner automating monthly VTI contributions and debt-free living.',
    awards: ['First Studio Launch'],
    baseStockCash: 92000,
    baseProperties: 28000,
    baseBusinessEquity: 24000,
    dailyGrowthRate: 0.00023,
  },
];
