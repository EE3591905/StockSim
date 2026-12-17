import { BusinessBlueprint, MarketEvent, OwnedBusiness } from '../types/wealth';
import { getMapRegion } from './mapRegions';

export const BUSINESS_BLUEPRINTS: BusinessBlueprint[] = [
  {
    id: 'biz-coffee',
    defaultName: 'Neighborhood Coffee Roastery',
    sector: 'Consumer',
    startupCost: 14500,
    baseDailyRevenue: 440,
    baseDailyUpkeep: 345,
    description:
      'High-repeat daily foot traffic selling espresso drinks and roasted beans. Modest margins at launch until regulars build up.',
    perkSummary: '21% target margin · Consumer sector',
  },
  {
    id: 'biz-detailing',
    defaultName: 'Mobile Car Detailing Fleet',
    sector: 'Consumer',
    startupCost: 22000,
    baseDailyRevenue: 590,
    baseDailyUpkeep: 430,
    description:
      'Equipped detailing vans providing ceramic coatings and interior restoration. Strong repeat corporate fleet accounts.',
    perkSummary: '27% target margin · Low rent overhead',
  },
  {
    id: 'biz-saas',
    defaultName: 'Indie SaaS Software Studio',
    sector: 'Technology',
    startupCost: 38000,
    baseDailyRevenue: 760,
    baseDailyUpkeep: 510,
    description:
      'B2B subscription software with high hosting and R&D expenses early on, but strong recurring revenue as marketing scales.',
    perkSummary: '33% target margin · Tech sector catalyst',
  },
  {
    id: 'biz-fitness',
    defaultName: 'Boutique Fitness & Recovery Club',
    sector: 'Healthcare',
    startupCost: 68000,
    baseDailyRevenue: 1420,
    baseDailyUpkeep: 1030,
    description:
      'Monthly membership studio with commercial lease and trainer payroll. Steady retention once reputation passes 75%.',
    perkSummary: '27% target margin · Healthcare sector',
  },
  {
    id: 'biz-logistics',
    defaultName: 'Regional Delivery & Logistics Hub',
    sector: 'Industrials',
    startupCost: 125000,
    baseDailyRevenue: 2850,
    baseDailyUpkeep: 2120,
    description:
      'Last-mile warehouse and sprinter fleet handling regional e-commerce contracts with fuel and maintenance demands.',
    perkSummary: '25% target margin · Industrials sector',
  },
  {
    id: 'biz-solar',
    defaultName: 'Solar & Battery Micro-Grid Co.',
    sector: 'Energy',
    startupCost: 210000,
    baseDailyRevenue: 4400,
    baseDailyUpkeep: 3180,
    description:
      'Commercial rooftop solar installations paired with utility storage contracts. Capital-intensive with durable long-term cash flow.',
    perkSummary: '28% target margin · Energy sector',
  },
];

export interface BusinessEconomics {
  dailyRevenue: number;
  operatingCost: number;
  payrollCost: number;
  estimatedTax: number;
  dailyUpkeep: number;
  dailyNetProfit: number;
  netMarginPercent: number;
  marketMultiplier: number;
  demandMultiplier: number;
  conditionMultiplier: number;
  regionName: string;
  regionRevMultiplier: number;
  regionCostMultiplier: number;
  sellValuation: number;
  upgradeOpsCost: number;
  hireStaffCost: number;
  marketingCost: number;
  maintenanceCost: number;
}

export function computeBusinessEconomics(
  biz: OwnedBusiness,
  activeEvent: MarketEvent | null
): BusinessEconomics {
  const reputation = typeof biz.reputation === 'number' ? biz.reputation : 65;
  const condition = typeof biz.condition === 'number' ? biz.condition : 100;
  const region = getMapRegion(biz.regionId);
  const regionRevMultiplier = region.sectorMultipliers[biz.sector] ?? 1.0;
  const regionCostMultiplier = region.overheadMultiplier;

  // New businesses ramp up from 55% reputation -> 100% full customer demand
  const demandMultiplier = 0.65 + (reputation / 100) * 0.55; // 0.65x at 0% rep -> 1.20x at 100% rep
  // Equipment/facility condition below 75% begins hurting customer fulfillment
  const conditionMultiplier = condition >= 75 ? 1.0 : 0.72 + (condition / 75) * 0.28;

  const opsBoost = 1 + (biz.level - 1) * 0.16;
  const staffRevenueBoost = 1 + biz.staffCount * 0.11;
  const marketingBoost = 1 + biz.marketingLevel * 0.12;

  const strategyRevMult =
    biz.strategy === 'Growth' ? 1.16 : biz.strategy === 'Lean' ? 0.9 : 1.0;
  const strategyCostMult =
    biz.strategy === 'Growth' ? 1.18 : biz.strategy === 'Lean' ? 0.82 : 1.0;

  let marketMultiplier = 1.0;
  let eventCostMultiplier = 1.0;
  if (activeEvent) {
    const impact = activeEvent.sectorImpacts[biz.sector] ?? activeEvent.defaultImpact;
    const extraRev = activeEvent.businessRevenueImpact ?? 0;
    const regionBonus =
      activeEvent.affectedRegionIds && activeEvent.affectedRegionIds.includes(region.id)
        ? 0.14
        : 0;
    marketMultiplier = Math.max(0.75, Math.min(1.42, 1 + impact * 2.2 + extraRev + regionBonus));
    if (biz.strategy === 'Steady' && marketMultiplier < 1) {
      marketMultiplier = 1 - (1 - marketMultiplier) * 0.45;
    }
    if (typeof activeEvent.businessCostImpact === 'number') {
      eventCostMultiplier = Math.max(0.8, Math.min(1.3, 1 + activeEvent.businessCostImpact));
    }
  }

  const dailyRevenue = Number(
    (
      biz.baseDailyRevenue *
      opsBoost *
      staffRevenueBoost *
      marketingBoost *
      demandMultiplier *
      conditionMultiplier *
      strategyRevMult *
      regionRevMultiplier *
      marketMultiplier
    ).toFixed(2)
  );

  // Separate fixed facility/supply overhead + staff payroll + tax (scaled by region rent & event costs)
  const operatingCost = Number(
    (
      biz.baseDailyUpkeep *
      (1 + (biz.level - 1) * 0.13) *
      strategyCostMult *
      regionCostMultiplier *
      eventCostMultiplier
    ).toFixed(2)
  );
  const payrollCost = Number(
    (
      biz.staffCount *
      (biz.baseDailyUpkeep * 0.14) *
      strategyCostMult *
      regionCostMultiplier *
      eventCostMultiplier
    ).toFixed(2)
  );
  const preTaxProfit = dailyRevenue - operatingCost - payrollCost;
  const estimatedTax = preTaxProfit > 0 ? Number((preTaxProfit * 0.18).toFixed(2)) : 0;

  const dailyUpkeep = Number((operatingCost + payrollCost + estimatedTax).toFixed(2));
  const dailyNetProfit = Number((dailyRevenue - dailyUpkeep).toFixed(2));
  const netMarginPercent =
    dailyRevenue > 0 ? Number(((dailyNetProfit / dailyRevenue) * 100).toFixed(1)) : 0;

  // Real-world valuation: tangible liquidation asset value + annualized earnings multiple (1.6x–2.4x)
  const assetValue = (biz.startupCost * 0.55 + biz.investedUpgrades * 0.6) * (0.6 + (condition / 100) * 0.4);
  const earningsMultiple = 1.4 + (reputation / 100) * 1.0;
  const earningsValue = Math.max(0, dailyNetProfit) * 365 * earningsMultiple;
  const sellValuation = Math.max(
    Math.round(biz.startupCost * 0.4),
    Math.round(assetValue * 0.5 + earningsValue * 0.45)
  );

  const upgradeOpsCost = Math.round(biz.startupCost * 0.42 * Math.pow(1.45, biz.level - 1));
  const hireStaffCost = Math.round(biz.startupCost * 0.18 * Math.pow(1.25, biz.staffCount));
  const marketingCost = Math.round(biz.startupCost * 0.24 * Math.pow(1.35, biz.marketingLevel));

  const wearPoints = Math.max(0, 100 - condition);
  const maintenanceCost =
    wearPoints <= 1 ? 0 : Math.max(75, Math.round((biz.startupCost * 0.08 * wearPoints) / 100));

  return {
    dailyRevenue,
    operatingCost,
    payrollCost,
    estimatedTax,
    dailyUpkeep,
    dailyNetProfit,
    netMarginPercent,
    marketMultiplier,
    demandMultiplier,
    conditionMultiplier,
    regionName: region.shortLabel,
    regionRevMultiplier,
    regionCostMultiplier,
    sellValuation,
    upgradeOpsCost,
    hireStaffCost,
    marketingCost,
    maintenanceCost,
  };
}
