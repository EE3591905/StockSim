import React, { useState } from 'react';
import { X, Wallet, AlertCircle, RotateCcw } from 'lucide-react';
import { formatCurrency } from '../utils/advisorEngine';

interface CashModalProps {
  isOpen: boolean;
  onClose: () => void;
  cashBalance: number;
  onCashAction: (type: 'DEPOSIT' | 'WITHDRAWAL', amount: number, note: string) => void;
  onResetAccount: () => void;
}

export const CashModal: React.FC<CashModalProps> = ({
  isOpen,
  onClose,
  cashBalance,
  onCashAction,
  onResetAccount,
}) => {
  const [mode, setMode] = useState<'DEPOSIT' | 'WITHDRAWAL'>('DEPOSIT');
  const [amount, setAmount] = useState('2500');
  const [note, setNote] = useState('Monthly wealth transfer');
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) {
      setError('Enter a dollar amount greater than zero.');
      return;
    }
    if (mode === 'WITHDRAWAL' && numeric > cashBalance) {
      setError(`You can withdraw up to ${formatCurrency(cashBalance)} in available cash.`);
      return;
    }
    onCashAction(
      mode,
      Number(numeric.toFixed(2)),
      note.trim() || (mode === 'DEPOSIT' ? 'Cash deposit' : 'Cash withdrawal')
    );
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cash-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <h2 id="cash-modal-title" className="text-base font-semibold text-slate-900">
              Manage Account Cash
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close cash management modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-center justify-between text-sm py-2 border-b border-slate-200">
            <span className="text-slate-600">Available Cash Balance</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(cashBalance)}
            </span>
          </div>

          <div className="flex p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('DEPOSIT');
                setNote('Monthly wealth transfer');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'DEPOSIT'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Deposit Money
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('WITHDRAWAL');
                setNote('Bank withdrawal');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'WITHDRAWAL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Withdraw Cash
            </button>
          </div>

          <div>
            <label htmlFor="cash-amount" className="block text-xs font-medium text-slate-600 mb-1.5">
              Amount (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                $
              </span>
              <input
                id="cash-amount"
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError(null);
                }}
                className="w-full h-11 pl-7 pr-4 font-mono text-base font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {[500, 1000, 5000, 10000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-3 py-1.5 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  ${preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="cash-note" className="block text-xs font-medium text-slate-600 mb-1.5">
              Note (optional)
            </label>
            <input
              id="cash-note"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Starter Portfolio
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAccount();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 whitespace-nowrap shrink-0"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
                >
                  Keep
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap shrink-0"
              >
                {mode === 'DEPOSIT' ? 'Deposit' : 'Withdraw'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
