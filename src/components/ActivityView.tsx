import React, { useMemo, useState } from 'react';
import { Download, XCircle, Clock } from 'lucide-react';
import { PortfolioState } from '../types/wealth';
import { formatCurrency, formatShares } from '../utils/advisorEngine';

interface ActivityViewProps {
  state: PortfolioState;
  onCancelOrder: (orderId: string) => void;
}

type ActivityFilter = 'ALL' | 'TRADES' | 'CASH' | 'REWARDS';

export const ActivityView: React.FC<ActivityViewProps> = ({
  state,
  onCancelOrder,
}) => {
  const [filter, setFilter] = useState<ActivityFilter>('ALL');
  const [query, setQuery] = useState('');

  const openOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'OPEN'),
    [state.orders]
  );

  const combinedRows = useMemo(() => {
    const tradeRows = state.orders
      .filter((o) => o.status !== 'OPEN')
      .map((o) => ({
        id: o.id,
        kind: 'TRADE' as const,
        date: o.createdAt,
        title: `${o.side === 'BUY' ? 'Bought' : 'Sold'} ${o.ticker}`,
        detail: `${formatShares(o.shares)} shares @ ${formatCurrency(o.pricePerShare)} · ${o.orderType}`,
        status: o.status,
        amount: o.side === 'BUY' ? -o.totalAmount : o.totalAmount,
      }));

    const cashRows = state.cashTransactions.map((c) => ({
      id: c.id,
      kind: 'CASH' as const,
      date: c.createdAt,
      title: c.type === 'DEPOSIT' ? 'Cash Deposit' : 'Cash Withdrawal',
      detail: c.note,
      status: 'COMPLETED',
      amount: c.type === 'DEPOSIT' ? c.amount : -c.amount,
    }));

    const rewardRows = (state.storePurchases ?? []).map((p) => ({
      id: p.id,
      kind: 'REWARDS' as const,
      date: p.createdAt,
      title: p.type === 'BUY' ? `Purchased ${p.itemName}` : `Sold Back ${p.itemName}`,
      detail: p.type === 'BUY' ? 'Shop & Garage purchase' : 'Sold collectible for 80% cash',
      status: 'COMPLETED',
      amount: p.type === 'BUY' ? -p.price : p.price,
    }));

    const merged = [...tradeRows, ...cashRows, ...rewardRows].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    const q = query.trim().toLowerCase();
    return merged.filter((row) => {
      const matchesTab =
        filter === 'ALL'
          ? true
          : filter === 'TRADES'
            ? row.kind === 'TRADE'
            : filter === 'CASH'
              ? row.kind === 'CASH'
              : row.kind === 'REWARDS';
      const matchesQ =
        !q || row.title.toLowerCase().includes(q) || row.detail.toLowerCase().includes(q);
      return matchesTab && matchesQ;
    });
  }, [state.orders, state.cashTransactions, state.storePurchases, filter, query]);

  const handleDownloadCsv = () => {
    const headers = ['Date', 'Type', 'Title', 'Details', 'Status', 'Cash Impact USD'];
    const lines = combinedRows.map((r) => [
      new Date(r.date).toISOString(),
      r.kind,
      `"${r.title}"`,
      `"${r.detail.replace(/"/g, '""')}"`,
      r.status,
      r.amount.toFixed(2),
    ]);
    const csv = [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'stocksim-activity.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Open Scheduled & Limit Orders */}
      {openOrders.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Pending Scheduled &amp; Limit Orders ({openOrders.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Scheduled trades execute at their set time; limit orders execute when the stock hits your target price
            </p>
          </div>
          <div className="divide-y divide-slate-200">
            {openOrders.map((order) => (
              <div
                key={order.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {order.orderType === 'SCHEDULED' ? 'Scheduled' : 'Limit'}{' '}
                      {order.side === 'BUY' ? 'Buy' : 'Sell'} {order.ticker}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {order.orderType === 'SCHEDULED'
                        ? `${formatShares(order.shares)} shares · Runs at ${order.scheduledLabel || 'scheduled time'}`
                        : `${formatShares(order.shares)} shares @ target ${formatCurrency(order.limitPrice ?? order.pricePerShare)}`}
                      <span aria-hidden="true"> · </span>
                      Est. {formatCurrency(order.totalAmount)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCancelOrder(order.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cancel Order</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Activity Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'All Activity' },
                { id: 'TRADES', label: 'Stock Trades' },
                { id: 'CASH', label: 'Cash & Dividends' },
                { id: 'REWARDS', label: 'Shop & Garage' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter history..."
              aria-label="Filter activity history"
              className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={combinedRows.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        {combinedRows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">No matching activity records</p>
            <p className="mt-1 text-xs text-slate-500">
              Trades, scheduled orders, deposits, and shop purchases will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Cash Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {combinedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(row.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.title}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{row.detail}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {row.status === 'CANCELLED' ? 'Cancelled' : 'Completed'}
                    </td>
                    <td
                      className={`py-3.5 px-6 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                        row.status === 'CANCELLED'
                          ? 'text-slate-400 line-through'
                          : row.amount >= 0
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                      }`}
                    >
                      {row.amount >= 0 ? '+' : ''}
                      {formatCurrency(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
