import React, { useMemo, useState } from 'react';
import { PortfolioState, PortfolioSummary, WealthGoal } from '../types/wealth';
import {
  computeStressTest,
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
  projectGoalTimeline,
} from '../utils/advisorEngine';
import { PriceChart } from './PriceChart';

interface AdvisorViewProps {
  state: PortfolioState;
  summary: PortfolioSummary;
  onUpdateGoal: (goal: WealthGoal) => void;
  onNavigateRewards: () => void;
}

const STRESS_SCENARIOS = [
  { id: 'recession', label: 'Recession (-25%)', marketMove: -0.25, techTilt: -0.04 },
  { id: 'tech-dip', label: 'Tech Selloff (-15%)', marketMove: -0.1, techTilt: -0.14 },
  { id: 'bull-run', label: 'Bull Surge (+22%)', marketMove: 0.22, techTilt: 0.06 },
] as const;

export const AdvisorView: React.FC<AdvisorViewProps> = ({
  state,
  summary,
  onUpdateGoal,
  onNavigateRewards,
}) => {
  const { goal } = state;
  const [scenarioId, setScenarioId] = useState<'recession' | 'tech-dip' | 'bull-run'>('recession');
  const hasStressTest = state.purchasedItemIds.includes('upgrade-stress-test');

  const activeScenario =
    STRESS_SCENARIOS.find((s) => s.id === scenarioId) ?? STRESS_SCENARIOS[0];
  const stressResult = useMemo(
    () => computeStressTest(summary, activeScenario.marketMove, activeScenario.techTilt),
    [summary, activeScenario]
  );

  const projection = useMemo(
    () =>
      projectGoalTimeline(
        summary.totalNetWorth,
        goal.monthlyContribution,
        goal.targetAmount,
        goal.riskPreference
      ),
    [summary.totalNetWorth, goal.monthlyContribution, goal.targetAmount, goal.riskPreference]
  );

  const boostedProjection = useMemo(
    () =>
      projectGoalTimeline(
        summary.totalNetWorth,
        goal.monthlyContribution + 500,
        goal.targetAmount,
        goal.riskPreference
      ),
    [summary.totalNetWorth, goal.monthlyContribution, goal.targetAmount, goal.riskPreference]
  );

  const projectionSeries = useMemo(() => {
    const horizon = Math.max(5, Math.min(25, goal.targetYears));
    return Array.from({ length: horizon + 1 }, (_, year) => ({
      label: year === 0 ? 'Today' : `Yr ${year}`,
      price: Number(projection.projectedAtHorizon(year).toFixed(0)),
      benchmark: Number(boostedProjection.projectedAtHorizon(year).toFixed(0)),
    }));
  }, [goal.targetYears, projection, boostedProjection]);

  const progressPct = Math.min(
    100,
    goal.targetAmount > 0 ? (summary.totalNetWorth / goal.targetAmount) * 100 : 0
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Goal Planner Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Your Wealth Target</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust your monthly savings and comfort with market swings to forecast your path
            </p>
          </div>

          <div>
            <label htmlFor="goal-title" className="block text-xs font-medium text-slate-600 mb-1.5">
              Goal Name
            </label>
            <input
              id="goal-title"
              type="text"
              maxLength={60}
              value={goal.title}
              onChange={(e) => onUpdateGoal({ ...goal, title: e.target.value })}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-target" className="block text-xs font-medium text-slate-600 mb-1.5">
                Target Amount ($)
              </label>
              <input
                id="goal-target"
                type="number"
                min={1000}
                step={5000}
                value={goal.targetAmount}
                onChange={(e) =>
                  onUpdateGoal({
                    ...goal,
                    targetAmount: Math.max(1000, Number(e.target.value) || 1000),
                  })
                }
                className="w-full h-10 px-3 font-mono text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="goal-monthly" className="block text-xs font-medium text-slate-600 mb-1.5">
                Monthly Savings ($)
              </label>
              <input
                id="goal-monthly"
                type="number"
                min={0}
                step={100}
                value={goal.monthlyContribution}
                onChange={(e) =>
                  onUpdateGoal({
                    ...goal,
                    monthlyContribution: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-10 px-3 font-mono text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="goal-years" className="font-medium text-slate-600">
                Planning Horizon
              </label>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {goal.targetYears} years
              </span>
            </div>
            <input
              id="goal-years"
              type="range"
              min={3}
              max={25}
              value={goal.targetYears}
              onChange={(e) =>
                onUpdateGoal({ ...goal, targetYears: Number(e.target.value) })
              }
              className="w-full accent-emerald-700"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Investing Style Preference
            </span>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
              {(['Conservative', 'Balanced', 'Growth'] as WealthGoal['riskPreference'][]).map(
                (pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => onUpdateGoal({ ...goal, riskPreference: pref })}
                    className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      goal.riskPreference === pref
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {pref}
                  </button>
                )
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {goal.riskPreference === 'Conservative'
                ? 'Prioritizes steady dividend payers and lower day-to-day swings (~5.5% historical planning rate).'
                : goal.riskPreference === 'Balanced'
                  ? 'Blends broad US index ETFs with select quality companies (~7.8% historical planning rate).'
                  : 'Focuses on long-term equity growth and tolerates bigger short-term dips (~9.5% planning rate).'}
            </p>
          </div>
        </section>

        {/* Projection Chart & Milestone Summary */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{goal.title || 'Wealth Projection'}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compares your current monthly savings against saving an extra $500/mo
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-sm font-semibold text-slate-900">
                {summary.totalNetWorth >= goal.targetAmount
                  ? 'Target reached'
                  : `Est. ${projection.years} yrs to target`}
              </div>
              <div className="text-xs text-slate-500">
                Assuming {(projection.annualRate * 100).toFixed(1)}% annual return
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5 font-mono tabular-nums">
              <span className="text-slate-600">
                Current: {formatCurrency(summary.totalNetWorth, 0)}
              </span>
              <span className="font-semibold text-slate-900">
                {progressPct.toFixed(1)}% of {formatCurrency(goal.targetAmount, 0)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
              <div
                className="h-full bg-emerald-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <PriceChart
            data={projectionSeries}
            showBenchmark
            benchmarkLabel="With +$500/mo"
            height={220}
          />

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs">
            <div>
              <div className="text-slate-500">In 5 Years</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatCurrency(projection.projectedAtHorizon(5), 0)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">In {goal.targetYears} Years</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatCurrency(projection.projectedAtHorizon(goal.targetYears), 0)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">+$500/mo Boost ({goal.targetYears}y)</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(boostedProjection.projectedAtHorizon(goal.targetYears), 0)}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Portfolio Stress-Test Simulator (Upgrade) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Crash &amp; Boom Portfolio Stress Test
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              See how your actual cash cushion and holdings would respond to sudden market shocks
            </p>
          </div>
          {!hasStressTest && (
            <button
              type="button"
              onClick={onNavigateRewards}
              className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Unlock in Rewards Shop ($4,500)
            </button>
          )}
        </div>

        {hasStressTest ? (
          <div className="pt-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {STRESS_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioId(sc.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    scenarioId === sc.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
              <div>
                <div className="text-xs text-slate-500">Projected Account Value</div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(stressResult.projectedNetWorth, 0)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Estimated Dollar Impact</div>
                <div
                  className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                    stressResult.dollarImpact >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {formatSignedCurrency(stressResult.dollarImpact, 0)} (
                  {formatPercent(stressResult.percentImpact, 1)})
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Biggest Mover in Your Holdings</div>
                <div className="mt-1 font-semibold text-slate-900">
                  {stressResult.dollarImpact < 0
                    ? stressResult.worstHitTicker || 'None'
                    : stressResult.bestHeldTicker || 'None'}
                </div>
                <div className="text-xs text-slate-500">
                  Cash ({formatCurrency(summary.cashValue, 0)}) stays 100% protected
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="pt-4 text-xs text-slate-600">
            Earn or use $4,500 of simulated cash in the Rewards Shop to unlock interactive recession, tech selloff, and bull-surge modeling on your live holdings.
          </p>
        )}
      </section>

      {/* Plain-English Guide */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Market Concepts in Plain English
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">Broad Index ETFs vs. Single Stocks</h3>
            <p className="text-slate-600">
              Buying a single company means your money rises or falls with that one business. An ETF like VTI or VOO bundles hundreds of companies together so one bad quarter doesn&apos;t derail your savings.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">Market Orders vs. Limit Orders</h3>
            <p className="text-slate-600">
              A Market Order buys or sells right away at today&apos;s live price. A Limit Order waits patiently and only triggers automatically if the stock reaches the exact target price you set.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">What Volatility (Beta) Means</h3>
            <p className="text-slate-600">
              The overall US market has a Beta of 1.00. A stock at 0.55 moves roughly half as sharply as the market on stormy days, while a 1.70 stock tends to swing much wider in both directions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
