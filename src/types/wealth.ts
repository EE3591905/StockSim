export type AssetSector =
  | 'Broad ETFs'
  | 'Technology'
  | 'Communication'
  | 'Consumer'
  | 'Healthcare'
  | 'Financials'
  | 'Industrials'
  | 'Energy'
  | 'Real Estate'
  | 'Utilities';

export type RiskLevel = 'Low' | 'Moderate' | 'High';

export type Timeframe = '1D' | '1W' | '1M' | '1Y';

export interface PricePoint {
  label: string;
  price: number;
  benchmark?: number;
}

export interface StockAsset {
  ticker: string;
  name: string;
  sector: AssetSector;
  assetClass: 'ETF' | 'Stock';
  price: number;
  openPrice: number;
  previousClose: number;
  peRatio: number | null;
  dividendYield: number; // annual % e.g. 1.45
  beta: number; // volatility relative to S&P 500
  marketCapLabel: string;
  riskLevel: RiskLevel;
  plainSummary: string;
  plainValuation: string;
  moveReasonUp: string;
  moveReasonDown: string;
  advisorNote: string;
  history: Record<Timeframe, PricePoint[]>;
}

export interface Holding {
  ticker: string;
  shares: number;
  averageCost: number;
}

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'SCHEDULED';
export type OrderStatus = 'FILLED' | 'OPEN' | 'CANCELLED';

export interface TradeOrder {
  id: string;
  ticker: string;
  side: OrderSide;
  orderType: OrderType;
  status: OrderStatus;
  shares: number;
  pricePerShare: number;
  limitPrice?: number;
  scheduledAt?: string;
  scheduledLabel?: string;
  totalAmount: number;
  createdAt: string;
  note?: string;
}

export interface CashTransaction {
  id: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  amount: number;
  createdAt: string;
  note: string;
}

export interface WealthGoal {
  title: string;
  targetAmount: number;
  monthlyContribution: number;
  targetYears: number;
  riskPreference: 'Conservative' | 'Balanced' | 'Growth';
}

export interface StoreItem {
  id: string;
  name: string;
  category: 'Upgrade' | 'Car' | 'Home' | 'Lifestyle';
  price: number;
  tagline: string;
  description: string;
  imageUrl?: string;
  photoLicense?: string;
  perkLabel?: string;
}

export interface StorePurchase {
  id: string;
  itemId: string;
  itemName: string;
  price: number;
  type: 'BUY' | 'SELL_BACK';
  createdAt: string;
}

export interface MarketEvent {
  id: string;
  title: string;
  summary: string;
  sectorImpacts: Partial<Record<AssetSector, number>>;
  defaultImpact: number;
  businessRevenueImpact?: number;
  businessCostImpact?: number;
  affectedRegionIds?: MapRegionId[];
  businessEffectNote?: string;
  suggestedMove?: {
    label: string;
    ticker: string;
    side: OrderSide;
    dollarAmount: number;
  };
}

export interface CustomTickerRecord {
  ticker: string;
  name: string;
  sector: AssetSector;
  startingPrice: number;
}

export type BusinessStrategy = 'Steady' | 'Growth' | 'Lean';

export type MapContinent =
  | 'North America'
  | 'South America'
  | 'Europe'
  | 'Africa & Middle East'
  | 'Asia-Pacific';

export type MapRegionId =
  | 'silicon-valley'
  | 'oklahoma-city'
  | 'austin'
  | 'arkansas'
  | 'new-york'
  | 'sao-paulo'
  | 'london'
  | 'zurich'
  | 'lagos'
  | 'dubai'
  | 'singapore'
  | 'tokyo'
  | 'sydney';

export interface MapRegion {
  id: MapRegionId;
  name: string;
  shortLabel: string;
  stateCode: string;
  continent: MapContinent;
  x: number;
  y: number;
  labelDx?: number;
  labelDy?: number;
  tagline: string;
  description: string;
  overheadMultiplier: number;
  propertyBonusPercent: number;
  sectorMultipliers: Partial<Record<AssetSector, number>>;
}

export interface BusinessBlueprint {
  id: string;
  defaultName: string;
  sector: AssetSector;
  startupCost: number;
  baseDailyRevenue: number;
  baseDailyUpkeep: number;
  description: string;
  perkSummary: string;
}

export interface OwnedBusiness {
  id: string;
  blueprintId: string;
  name: string;
  sector: AssetSector;
  regionId?: MapRegionId;
  startupCost: number;
  investedUpgrades: number;
  level: number;
  staffCount: number;
  marketingLevel: number;
  strategy: BusinessStrategy;
  baseDailyRevenue: number;
  baseDailyUpkeep: number;
  totalRevenueEarned: number;
  totalNetProfitEarned: number;
  reputation: number;
  condition: number;
  daysActive: number;
  lastDayNet: number;
  isPaused: boolean;
  foundedAt: string;
}

export interface PortfolioState {
  playerName: string;
  playerBio: string;
  homeRegionId?: MapRegionId;
  earnedAwards: string[];
  lifeNumber: number;
  cash: number;
  holdings: Holding[];
  orders: TradeOrder[];
  cashTransactions: CashTransaction[];
  watchlist: string[];
  goal: WealthGoal;
  marketDayOffset: number;
  purchasedItemIds: string[];
  storePurchases: StorePurchase[];
  totalDividendsEarned: number;
  activeEvent: MarketEvent | null;
  privateClientTheme: boolean;
  customTickers: CustomTickerRecord[];
  dayTradeRealizedPL: number;
  dayTradesCount: number;
  businesses: OwnedBusiness[];
  totalBusinessProfit: number;
  itemLocations: Record<string, MapRegionId>;
  lastActiveAt?: number;
}

export interface HoldingValuation extends Holding {
  asset: StockAsset;
  marketValue: number;
  costBasis: number;
  totalReturn: number;
  totalReturnPercent: number;
  dayChangeDollar: number;
  dayChangePercent: number;
  portfolioWeight: number;
}

export interface AdvisorInsight {
  id: string;
  severity: 'positive' | 'caution' | 'action';
  category: string;
  title: string;
  explanation: string;
  suggestedAction?: {
    label: string;
    ticker: string;
    side: OrderSide;
    dollarAmount: number;
  };
}

export interface PortfolioSummary {
  totalNetWorth: number;
  investedValue: number;
  cashValue: number;
  cashPercentage: number;
  totalGainDollar: number;
  totalGainPercent: number;
  dayGainDollar: number;
  dayGainPercent: number;
  weightedBeta: number;
  riskProfileLabel: 'Steady & Defensive' | 'Balanced Growth' | 'High Growth';
  estimatedAnnualDividends: number;
  diversificationStatus: 'Well Diversified' | 'Moderately Concentrated' | 'Highly Concentrated';
  sectorBreakdown: { sector: AssetSector | 'Cash'; value: number; percentage: number }[];
  valuations: HoldingValuation[];
}
