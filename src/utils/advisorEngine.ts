import {
  AdvisorInsight,
  AssetSector,
  HoldingValuation,
  PortfolioState,
  PortfolioSummary,
  PricePoint,
  StockAsset,
  Timeframe,
} from '../types/wealth';

export function formatCurrency(value: number, decimals = 2): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatSignedCurrency(value: number, decimals = 2): string {
  if (Math.abs(value) < 0.005) return '$0.00';
  return value > 0 ? `+${formatCurrency(value, decimals)}` : formatCurrency(value, decimals);
}

export function formatPercent(value: number, decimals = 2): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(decimals)}%`;
}

export function formatShares(shares: number): string {
  if (Math.abs(shares - Math.round(shares)) < 0.0001) {
    return Math.round(shares).toLocaleString('en-US');
  }
  return shares.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function computePortfolioSummary(
  state: PortfolioState,
  assets: StockAsset[]
): PortfolioSummary {
  const assetMap = new Map(assets.map((a) => [a.ticker, a]));

  const rawValuations: Omit<HoldingValuation, 'portfolioWeight'>[] = [];
  let investedValue = 0;
  let totalCostBasis = 0;
  let dayGainDollar = 0;
  let weightedBetaSum = 0;
  let estimatedAnnualDividends = 0;

  for (const holding of state.holdings) {
    if (holding.shares <= 0.00001) continue;
    const asset = assetMap.get(holding.ticker);
    if (!asset) continue;

    const marketValue = holding.shares * asset.price;
    const costBasis = holding.shares * holding.averageCost;
    const totalReturn = marketValue - costBasis;
    const totalReturnPercent = costBasis > 0 ? (totalReturn / costBasis) * 100 : 0;
    const dayChangeDollar = holding.shares * (asset.price - asset.previousClose);
    const dayChangePercent =
      asset.previousClose > 0
        ? ((asset.price - asset.previousClose) / asset.previousClose) * 100
        : 0;

    investedValue += marketValue;
    totalCostBasis += costBasis;
    dayGainDollar += dayChangeDollar;
    weightedBetaSum += marketValue * asset.beta;
    estimatedAnnualDividends += marketValue * (asset.dividendYield / 100);

    rawValuations.push({
      ...holding,
      asset,
      marketValue,
      costBasis,
      totalReturn,
      totalReturnPercent,
      dayChangeDollar,
      dayChangePercent,
    });
  }

  const totalNetWorth = investedValue + state.cash;
  const cashPercentage = totalNetWorth > 0 ? (state.cash / totalNetWorth) * 100 : 100;
  const totalGainDollar = investedValue - totalCostBasis;
  const totalGainPercent = totalCostBasis > 0 ? (totalGainDollar / totalCostBasis) * 100 : 0;
  const previousInvested = investedValue - dayGainDollar + state.cash;
  const dayGainPercent = previousInvested > 0 ? (dayGainDollar / previousInvested) * 100 : 0;
  const weightedBeta = investedValue > 0 ? weightedBetaSum / investedValue : 0;

  const valuations: HoldingValuation[] = rawValuations
    .map((v) => ({
      ...v,
      portfolioWeight: totalNetWorth > 0 ? (v.marketValue / totalNetWorth) * 100 : 0,
    }))
    .sort((a, b) => b.marketValue - a.marketValue);

  const sectorTotals = new Map<AssetSector | 'Cash', number>();
  for (const v of valuations) {
    sectorTotals.set(
      v.asset.sector,
      (sectorTotals.get(v.asset.sector) ?? 0) + v.marketValue
    );
  }
  if (state.cash > 0) {
    sectorTotals.set('Cash', state.cash);
  }

  const sectorBreakdown = Array.from(sectorTotals.entries())
    .map(([sector, value]) => ({
      sector,
      value,
      percentage: totalNetWorth > 0 ? (value / totalNetWorth) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const riskProfileLabel: PortfolioSummary['riskProfileLabel'] =
    weightedBeta < 0.85
      ? 'Steady & Defensive'
      : weightedBeta <= 1.15
        ? 'Balanced Growth'
        : 'High Growth';

  const maxSingleStockWeight = valuations.reduce(
    (max, v) => (v.asset.assetClass === 'Stock' ? Math.max(max, v.portfolioWeight) : max),
    0
  );
  const etfWeight = valuations
    .filter((v) => v.asset.assetClass === 'ETF')
    .reduce((sum, v) => sum + v.portfolioWeight, 0);

  const diversificationStatus: PortfolioSummary['diversificationStatus'] =
    maxSingleStockWeight > 30 || (valuations.length < 3 && etfWeight < 40)
      ? 'Highly Concentrated'
      : maxSingleStockWeight > 20 || valuations.length < 4
        ? 'Moderately Concentrated'
        : 'Well Diversified';

  return {
    totalNetWorth,
    investedValue,
    cashValue: state.cash,
    cashPercentage,
    totalGainDollar,
    totalGainPercent,
    dayGainDollar,
    dayGainPercent,
    weightedBeta,
    riskProfileLabel,
    estimatedAnnualDividends,
    diversificationStatus,
    sectorBreakdown,
    valuations,
  };
}

export function generateAdvisorInsights(
  state: PortfolioState,
  summary: PortfolioSummary,
  assets: StockAsset[]
): AdvisorInsight[] {
  const insights: AdvisorInsight[] = [];

  // 1. Cash balance guidance
  if (summary.cashPercentage > 22 && summary.cashValue >= 2000) {
    const deployAmount = Math.round((summary.cashValue - summary.totalNetWorth * 0.1) / 100) * 100;
    insights.push({
      id: 'insight-cash-drag',
      severity: 'action',
      category: 'Cash Efficiency',
      title: `${summary.cashPercentage.toFixed(0)}% of your wealth is sitting in idle cash`,
      explanation: `Keeping a 10% cash safety cushion (${formatCurrency(summary.totalNetWorth * 0.1, 0)}) is healthy, while putting extra cash into a broad market index like VTI helps your money outpace inflation over time.`,
      suggestedAction:
        deployAmount >= 500
          ? {
              label: `Invest ${formatCurrency(deployAmount, 0)} in VTI`,
              ticker: 'VTI',
              side: 'BUY',
              dollarAmount: deployAmount,
            }
          : undefined,
    });
  } else if (summary.cashPercentage < 5 && summary.totalNetWorth > 0) {
    insights.push({
      id: 'insight-low-cash',
      severity: 'caution',
      category: 'Liquidity Cushion',
      title: 'Cash reserve is below 5% of your account',
      explanation:
        'Having very little cash available limits your ability to buy dips without selling existing investments first. Consider directing your next deposit toward a 5–10% cash buffer.',
    });
  } else {
    insights.push({
      id: 'insight-cash-balanced',
      severity: 'positive',
      category: 'Cash Efficiency',
      title: `Cash cushion is well balanced at ${summary.cashPercentage.toFixed(1)}%`,
      explanation:
        'You hold enough cash to act on new market opportunities without letting excessive idle funds drag down long-term compounding.',
    });
  }

  // 2. Single-stock concentration check
  const topSingleStock = summary.valuations.find(
    (v) => v.asset.assetClass === 'Stock' && v.portfolioWeight > 22
  );
  if (topSingleStock) {
    const trimAmount = Math.max(
      250,
      Math.round((topSingleStock.marketValue - summary.totalNetWorth * 0.15) / 100) * 100
    );
    insights.push({
      id: 'insight-concentration',
      severity: 'caution',
      category: 'Diversification',
      title: `${topSingleStock.asset.ticker} makes up ${topSingleStock.portfolioWeight.toFixed(1)}% of your net worth`,
      explanation: `Putting more than 20% into a single company increases bumpiness if that company hits a rough quarter. Trimming back toward 15% and spreading into broad funds lowers risk.`,
      suggestedAction: {
        label: `Trim ${formatCurrency(trimAmount, 0)} of ${topSingleStock.asset.ticker}`,
        ticker: topSingleStock.asset.ticker,
        side: 'SELL',
        dollarAmount: trimAmount,
      },
    });
  } else if (summary.valuations.length > 0) {
    insights.push({
      id: 'insight-diversification-good',
      severity: 'positive',
      category: 'Diversification',
      title: 'No single company dominates your portfolio',
      explanation:
        'Your individual stock positions stay within prudent weight limits, protecting your overall wealth if any single company underperforms.',
    });
  }

  // 3. Risk alignment vs stated goal preference
  const targetBetaRange =
    state.goal.riskPreference === 'Conservative'
      ? [0.55, 0.85]
      : state.goal.riskPreference === 'Balanced'
        ? [0.85, 1.12]
        : [1.05, 1.45];

  if (summary.investedValue === 0) {
    insights.push({
      id: 'insight-start-investing',
      severity: 'action',
      category: 'Getting Started',
      title: 'Your cash is ready to be put to work',
      explanation:
        'Start with a broad index ETF such as VOO or VTI to capture the growth of hundreds of leading US companies in one simple trade.',
      suggestedAction: {
        label: 'Buy $5,000 of VOO',
        ticker: 'VOO',
        side: 'BUY',
        dollarAmount: Math.min(5000, Math.floor(state.cash)),
      },
    });
  } else if (summary.weightedBeta > targetBetaRange[1]) {
    insights.push({
      id: 'insight-risk-high',
      severity: 'caution',
      category: 'Risk Alignment',
      title: `Portfolio swings are sharper than your ${state.goal.riskPreference} target`,
      explanation: `Your holdings carry a volatility score (Beta) of ${summary.weightedBeta.toFixed(2)} compared to the market average of 1.00. Adding steady dividend funds like SCHD can smooth out ups and downs.`,
      suggestedAction:
        state.cash >= 1000
          ? {
              label: 'Add $2,000 in SCHD',
              ticker: 'SCHD',
              side: 'BUY',
              dollarAmount: Math.min(2000, Math.floor(state.cash)),
            }
          : undefined,
    });
  } else if (summary.weightedBeta < targetBetaRange[0]) {
    const growthAsset = assets.find((a) => a.ticker === 'VOO');
    insights.push({
      id: 'insight-risk-low',
      severity: 'action',
      category: 'Risk Alignment',
      title: `Portfolio is more conservative than your ${state.goal.riskPreference} goal`,
      explanation: `With a volatility score of ${summary.weightedBeta.toFixed(2)}, your holdings may grow more slowly than the broad S&P 500 over 5–10 years.`,
      suggestedAction:
        growthAsset && state.cash >= 1000
          ? {
              label: 'Add $2,000 in VOO',
              ticker: 'VOO',
              side: 'BUY',
              dollarAmount: Math.min(2000, Math.floor(state.cash)),
            }
          : undefined,
    });
  } else {
    insights.push({
      id: 'insight-risk-aligned',
      severity: 'positive',
      category: 'Risk Alignment',
      title: `Risk level matches your ${state.goal.riskPreference} wealth plan`,
      explanation: `Your weighted market sensitivity is ${summary.weightedBeta.toFixed(2)} (1.00 matches the S&P 500), keeping growth potential and stability in sync.`,
    });
  }

  return insights;
}

export function buildPortfolioChartSeries(
  state: PortfolioState,
  assets: StockAsset[],
  timeframe: Timeframe
): PricePoint[] {
  const assetMap = new Map(assets.map((a) => [a.ticker, a]));
  const sampleAsset = assets[0];
  const baseTimeline = sampleAsset.history[timeframe];
  const count = baseTimeline.length;

  const benchmarkBase = assets.find((a) => a.ticker === 'VOO')?.history[timeframe] ?? baseTimeline;
  const startBench = benchmarkBase[0]?.price || 1;

  const rawPoints = baseTimeline.map((pt, idx) => {
    let investedAtPoint = 0;
    for (const h of state.holdings) {
      const asset = assetMap.get(h.ticker);
      if (!asset) continue;
      const pointPrice = asset.history[timeframe][idx]?.price ?? asset.price;
      investedAtPoint += h.shares * pointPrice;
    }
    const totalAtPoint = Number((investedAtPoint + state.cash).toFixed(2));
    return {
      label: pt.label,
      price: totalAtPoint,
      benchRatio: (benchmarkBase[idx]?.price ?? startBench) / startBench,
    };
  });

  const startPortfolio = rawPoints[0]?.price || 1;
  return rawPoints.map((p, idx) => ({
    label: p.label,
    price: idx === count - 1 ? Number(rawPoints[count - 1].price.toFixed(2)) : p.price,
    benchmark: Number((startPortfolio * p.benchRatio).toFixed(2)),
  }));
}

export function projectGoalTimeline(
  currentNetWorth: number,
  monthlyContribution: number,
  targetAmount: number,
  riskPreference: 'Conservative' | 'Balanced' | 'Growth'
): { years: number; projectedAtHorizon: (horizonYears: number) => number; annualRate: number } {
  const annualRate =
    riskPreference === 'Conservative' ? 0.055 : riskPreference === 'Balanced' ? 0.078 : 0.095;
  const monthlyRate = annualRate / 12;

  let balance = currentNetWorth;
  let months = 0;
  while (balance < targetAmount && months < 600) {
    balance = balance * (1 + monthlyRate) + monthlyContribution;
    months++;
  }

  const projectedAtHorizon = (horizonYears: number) => {
    let b = currentNetWorth;
    for (let m = 0; m < horizonYears * 12; m++) {
      b = b * (1 + monthlyRate) + monthlyContribution;
    }
    return b;
  };

  return {
    years: Number((months / 12).toFixed(1)),
    projectedAtHorizon,
    annualRate,
  };
}

export function computeStressTest(
  summary: PortfolioSummary,
  marketMovePct: number,
  techTiltPct = 0
): {
  projectedNetWorth: number;
  dollarImpact: number;
  percentImpact: number;
  worstHitTicker: string | null;
  bestHeldTicker: string | null;
} {
  let newInvested = 0;
  let worstDelta = Infinity;
  let bestDelta = -Infinity;
  let worstHitTicker: string | null = null;
  let bestHeldTicker: string | null = null;

  for (const val of summary.valuations) {
    const sectorBonus = val.asset.sector === 'Technology' ? techTiltPct : 0;
    const assetMove = marketMovePct * val.asset.beta + sectorBonus;
    const clampedMove = Math.max(-0.85, assetMove);
    const nextVal = val.marketValue * (1 + clampedMove);
    const delta = nextVal - val.marketValue;
    newInvested += nextVal;

    if (delta < worstDelta) {
      worstDelta = delta;
      worstHitTicker = val.ticker;
    }
    if (delta > bestDelta) {
      bestDelta = delta;
      bestHeldTicker = val.ticker;
    }
  }

  const projectedNetWorth = newInvested + summary.cashValue;
  const dollarImpact = projectedNetWorth - summary.totalNetWorth;
  const percentImpact =
    summary.totalNetWorth > 0 ? (dollarImpact / summary.totalNetWorth) * 100 : 0;

  return {
    projectedNetWorth,
    dollarImpact,
    percentImpact,
    worstHitTicker,
    bestHeldTicker,
  };
}

export function formatSimTimeline(marketDayOffset: number): {
  yearNumber: number;
  dayOfYear: number;
  totalDays: number;
  formattedDate: string;
  shortLabel: string;
} {
  const safeDays = Math.max(0, Math.floor(marketDayOffset));
  const yearNumber = Math.floor(safeDays / 365) + 1;
  const dayOfYear = (safeDays % 365) + 1;

  // Base simulation start date anchored cleanly to Sep 10, 2026
  const baseDate = new Date(2026, 8, 10);
  baseDate.setDate(baseDate.getDate() + safeDays);
  const formattedDate = baseDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return {
    yearNumber,
    dayOfYear,
    totalDays: safeDays,
    formattedDate,
    shortLabel: `Year ${yearNumber} · Day ${dayOfYear}`,
  };
}

