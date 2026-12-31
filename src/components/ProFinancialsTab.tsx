import { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Pencil,
  Check,
  X,
  Coins,
  BarChart3,
  FileSpreadsheet,
} from 'lucide-react';
import { api } from '../lib/api';
import { downloadExcelWorkbook } from '../lib/excelExport';
import type { ProFinancialsResponse } from '../types';

function money(val: number) {
  return `$${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ProFinancialsTab({
  financials,
  businessName,
  onReload,
}: {
  financials: ProFinancialsResponse | null;
  businessName: string;
  onReload: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'accepted' | 'sent' | 'declined'>('all');
  const [editingQuoteId, setEditingQuoteId] = useState<number | null>(null);
  const [editAmountVal, setEditAmountVal] = useState('');
  const [savingAmount, setSavingAmount] = useState(false);

  if (!financials) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Loading financial summary...
      </div>
    );
  }

  const { summary, monthly, ledger, transactions = [] } = financials;
  const totalSiteSpend = summary.totalSiteSpendUsd ?? summary.totalLeadSpendUsd;
  const dealSpend = summary.dealSpendUsd ?? 0;
  const prioritySpend = summary.prioritySpendUsd ?? 0;

  const filteredLedger = ledger.filter((row) =>
    statusFilter === 'all' ? true : row.status === statusFilter
  );

  const totalPipelineValue =
    summary.acceptedRevenue + summary.pendingValue + summary.declinedValue;
  const acceptedPct =
    totalPipelineValue > 0 ? Math.round((summary.acceptedRevenue / totalPipelineValue) * 100) : 0;
  const pendingPct =
    totalPipelineValue > 0 ? Math.round((summary.pendingValue / totalPipelineValue) * 100) : 0;
  const declinedPct =
    totalPipelineValue > 0 ? Math.max(0, 100 - acceptedPct - pendingPct) : 0;

  const handleSaveFinalAmount = async (quoteId: number) => {
    const num = Number(editAmountVal);
    if (Number.isNaN(num) || num < 0) return;
    setSavingAmount(true);
    try {
      await api(`/api/quotes/${quoteId}/amount`, {
        method: 'PATCH',
        body: JSON.stringify({ final_amount: num }),
      });
      setEditingQuoteId(null);
      setEditAmountVal('');
      onReload();
    } catch {
      // ignore
    } finally {
      setSavingAmount(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Quote ID',
      'Project Title',
      'Service',
      'Location',
      'Customer',
      'Status',
      'Job Status',
      'Quoted Estimate',
      'Billed / Parsed Amount (USD)',
      'Credits Spent',
      'Lead Cost (USD)',
      'Net Profit (USD)',
      'Decline Reason',
      'Customer Counter Price',
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = ledger.map((r) => [
      r.created_at,
      r.id,
      r.request_title,
      r.service_name,
      r.request_location,
      r.customer_name,
      r.status,
      r.request_status,
      r.price_estimate,
      r.parsed_amount.toFixed(2),
      r.credit_cost,
      r.lead_cost_usd.toFixed(2),
      r.net_profit_usd.toFixed(2),
      r.decline_reason,
      r.counter_price,
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ContiList-Financials-${businessName.replace(/[^a-z0-9]+/gi, '-')}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    const safeBiz = businessName.replace(/[^a-z0-9]+/gi, '-');

    const summaryRows: (string | number)[][] = [
      ['Metric', 'Value'],
      ['Business Name', businessName],
      ['Report Date', dateStr],
      ['Gross Revenue — Accepted (USD)', summary.acceptedRevenue],
      ['Completed Revenue (USD)', summary.completedRevenue],
      ['In-Progress Hired Revenue (USD)', summary.inProgressRevenue],
      ['Pending Pipeline Value (USD)', summary.pendingValue],
      ['Declined Quote Value (USD)', summary.declinedValue],
      ['Lead Unlock Spend (USD)', summary.totalLeadSpendUsd],
      ['Local Deals / Ad Spend (USD)', dealSpend],
      ['Priority Membership Spend (USD)', prioritySpend],
      ['Total ContiList Site Spend (USD)', totalSiteSpend],
      ['Net Profit After All Site Spend (USD)', summary.netProfitUsd],
      ['Total Credits Purchased (USD)', summary.totalCreditsPurchasedUsd],
      ['ROI Multiple', summary.roiMultiple],
      ['Accepted Quotes', summary.acceptedCount],
      ['Pending Quotes', summary.pendingCount],
      ['Declined Quotes', summary.declinedCount],
      ['Win Rate (%)', summary.winRatePct],
      ['Average Job Value (USD)', summary.avgJobValue],
      ['Cost Per Hire (USD)', summary.costPerHire],
      ['Credits Used', summary.totalCreditsUsed],
      ['Current Credit Balance', summary.currentCredits],
      ['Credit Rate (USD/Credit)', summary.pricePerCreditUsd],
    ];

    const monthlyRows: (string | number)[][] = [
      ['Month', 'Accepted Jobs', 'Declined Jobs', 'Pending', 'Gross Revenue (USD)', 'Declined Value (USD)', 'Lead Spend (USD)', 'Net Profit (USD)'],
      ...monthly.map((m) => [
        m.month,
        m.acceptedCount,
        m.declinedCount,
        m.pendingCount,
        m.revenue,
        m.declinedValue,
        m.leadSpend,
        m.netProfit,
      ]),
    ];

    const ledgerRows: (string | number)[][] = [
      [
        'Date',
        'Quote ID',
        'Project Title',
        'Service',
        'Location',
        'Customer',
        'Quote Status',
        'Job Status',
        'Quoted Estimate',
        'Billed / Job Value (USD)',
        'Credits Spent',
        'Lead Cost (USD)',
        'Net Impact (USD)',
        'Decline Reason',
        'Customer Counter Price',
      ],
      ...ledger.map((r) => [
        r.created_at,
        r.id,
        r.request_title,
        r.service_name,
        r.request_location,
        r.customer_name,
        r.status,
        r.request_status,
        r.price_estimate,
        r.parsed_amount,
        r.credit_cost,
        r.lead_cost_usd,
        r.status === 'accepted' ? r.net_profit_usd : -r.lead_cost_usd,
        r.decline_reason,
        r.counter_price,
      ]),
    ];

    const spendRows: (string | number)[][] = [
      ['Date', 'Description', 'Credits Delta', 'Amount (USD)'],
      ...transactions.map((t) => [t.created_at, t.description, t.credits_delta, Number(t.amount_usd || 0)]),
    ];

    downloadExcelWorkbook(`ContiList-Financials-${safeBiz}-${dateStr}.xlsx`, [
      { name: 'Financial Summary', rows: summaryRows },
      { name: 'Monthly P&L', rows: monthlyRows },
      { name: 'Quote & Revenue Ledger', rows: ledgerRows },
      { name: 'Site Credit Spend', rows: spendRows },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Business Financials & ROI Report
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track gross revenue from accepted quotes, lost/declined quote value, ContiList lead
            spend ($2.50/credit), and net profit for accounting & taxes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Gross Revenue (Accepted)</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900">
            {money(summary.acceptedRevenue)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 space-y-0.5">
            <div>
              Completed: <strong className="text-slate-700">{money(summary.completedRevenue)}</strong>
            </div>
            <div>
              In-Progress:{' '}
              <strong className="text-slate-700">{money(summary.inProgressRevenue)}</strong>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Net Profit (After Lead Spend)</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div
            className={`font-display text-2xl font-extrabold ${
              summary.netProfitUsd >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {summary.netProfitUsd >= 0 ? money(summary.netProfitUsd) : `-${money(Math.abs(summary.netProfitUsd))}`}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 space-y-0.5">
            <div>
              ROI Return:{' '}
              <strong className="text-blue-700">
                {summary.roiMultiple > 0 ? `${summary.roiMultiple}x` : '—'}
              </strong>
            </div>
            <div>
              Avg Job Value: <strong className="text-slate-700">{money(summary.avgJobValue)}</strong>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Accepted vs Declined</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900">
            {summary.winRatePct}%{' '}
            <span className="text-xs font-semibold text-slate-500">Win Rate</span>
          </div>
          <div className="text-xs text-slate-500 mt-1.5 space-y-0.5">
            <div className="text-emerald-700 font-medium">
              Accepted: {summary.acceptedCount} ({money(summary.acceptedRevenue)})
            </div>
            <div className="text-red-600 font-medium">
              Declined: {summary.declinedCount} ({money(summary.declinedValue)})
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Total ContiList Site Spend</span>
            <Coins className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900">
            {money(totalSiteSpend)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 space-y-0.5">
            <div>
              Leads: <strong className="text-slate-700">{money(summary.totalLeadSpendUsd)}</strong>{' '}
              • Deals: <strong className="text-slate-700">{money(dealSpend)}</strong>
            </div>
            <div>
              Credits Spent:{' '}
              <strong className="text-slate-700">{summary.totalCreditsUsed} cr</strong>
              {prioritySpend > 0 ? ` • Priority: ${money(prioritySpend)}` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Accepted / Pending / Declined Visual Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-sm font-bold text-slate-900">
            Quote Pipeline Breakdown ({summary.totalQuotes} Total Quotes)
          </span>
          <span className="text-xs text-slate-500">
            Total Quoted Value: <strong className="text-slate-800">{money(totalPipelineValue)}</strong>
          </span>
        </div>

        <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
          {acceptedPct > 0 && (
            <div
              className="bg-emerald-500 h-full"
              style={{ width: `${acceptedPct}%` }}
              title={`Accepted: ${money(summary.acceptedRevenue)}`}
            />
          )}
          {pendingPct > 0 && (
            <div
              className="bg-amber-400 h-full"
              style={{ width: `${pendingPct}%` }}
              title={`Pending: ${money(summary.pendingValue)}`}
            />
          )}
          {declinedPct > 0 && (
            <div
              className="bg-red-400 h-full"
              style={{ width: `${declinedPct}%` }}
              title={`Declined: ${money(summary.declinedValue)}`}
            />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <strong>Accepted ({summary.acceptedCount}):</strong> {money(summary.acceptedRevenue)}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <strong>Pending ({summary.pendingCount}):</strong> {money(summary.pendingValue)}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
            <strong>Declined ({summary.declinedCount}):</strong> {money(summary.declinedValue)}
          </span>
        </div>
      </div>

      {/* Monthly P&L Table */}
      {monthly.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-display font-bold text-base text-slate-900">
              Monthly Profit & Loss Summary
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold">
                <tr>
                  <th className="px-6 py-3">Month</th>
                  <th className="px-4 py-3">Accepted</th>
                  <th className="px-4 py-3">Declined</th>
                  <th className="px-4 py-3">Gross Revenue</th>
                  <th className="px-4 py-3">Declined Value</th>
                  <th className="px-4 py-3">Lead Spend</th>
                  <th className="px-6 py-3 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {monthly.map((m) => (
                  <tr key={m.month} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-bold text-slate-900">{m.month}</td>
                    <td className="px-4 py-3 text-emerald-700 font-semibold">{m.acceptedCount}</td>
                    <td className="px-4 py-3 text-red-600 font-semibold">{m.declinedCount}</td>
                    <td className="px-4 py-3 font-semibold">{money(m.revenue)}</td>
                    <td className="px-4 py-3 text-slate-500">{money(m.declinedValue)}</td>
                    <td className="px-4 py-3 text-amber-700">-{money(m.leadSpend)}</td>
                    <td
                      className={`px-6 py-3 text-right font-bold ${
                        m.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {m.netProfit >= 0 ? money(m.netProfit) : `-${money(Math.abs(m.netProfit))}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed Job & Quote Financial Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Complete Quote & Revenue Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Click the edit icon on any quote to record the exact final billed amount.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'accepted', label: 'Accepted' },
                { id: 'sent', label: 'Pending' },
                { id: 'declined', label: 'Declined' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  statusFilter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No quotes match this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold">
                <tr>
                  <th className="px-6 py-3">Date / Project</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Job Value</th>
                  <th className="px-4 py-3">Lead Cost</th>
                  <th className="px-6 py-3 text-right">Net Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedger.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="font-bold text-slate-900">{row.request_title}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.service_name} • {row.created_at.slice(0, 10)}
                      </div>
                      {row.status === 'declined' && (row.decline_reason || row.counter_price) && (
                        <div className="text-[11px] text-red-600 mt-0.5">
                          {row.decline_reason}
                          {row.counter_price ? ` (Counter: ${row.counter_price})` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 font-medium">{row.customer_name}</td>
                    <td className="px-4 py-3.5">
                      {row.status === 'accepted' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Accepted
                        </span>
                      ) : row.status === 'declined' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-bold">
                          <XCircle className="w-3 h-3" /> Declined
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {editingQuoteId === row.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editAmountVal}
                            onChange={(e) => setEditAmountVal(e.target.value)}
                            className="w-24 px-2 py-1 rounded-lg border border-blue-400 text-xs"
                          />
                          <button
                            type="button"
                            disabled={savingAmount}
                            onClick={() => handleSaveFinalAmount(row.id)}
                            className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                            title="Save amount"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingQuoteId(null)}
                            className="p-1 rounded bg-slate-200 text-slate-600 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">
                            {money(row.parsed_amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuoteId(row.id);
                              setEditAmountVal(String(row.parsed_amount));
                            }}
                            className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                            title="Edit actual billed amount"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                        {row.final_amount !== null ? 'Recorded final' : row.price_estimate}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-amber-700 font-medium">
                      -{money(row.lead_cost_usd)}{' '}
                      <span className="text-[10px] text-slate-400">({row.credit_cost} cr)</span>
                    </td>
                    <td
                      className={`px-6 py-3.5 text-right font-bold ${
                        row.status === 'accepted'
                          ? row.net_profit_usd >= 0
                            ? 'text-emerald-700'
                            : 'text-red-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {row.status === 'accepted'
                        ? row.net_profit_usd >= 0
                          ? `+${money(row.net_profit_usd)}`
                          : `-${money(Math.abs(row.net_profit_usd))}`
                        : `-${money(row.lead_cost_usd)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Site Credit & Ad Spend Log */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              ContiList Credit & Site Spend Log
            </h3>
            <p className="text-xs text-slate-500">
              Every credit spent on leads, Local Deals, Priority Membership, and credit pack purchases.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-700">
            Wallet: {summary.currentCredits} cr ({money(summary.currentCreditsValueUsd)})
          </span>
        </div>
        {transactions.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No credit transactions recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="px-6 py-3 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">{t.description}</div>
                  <div className="text-[11px] text-slate-400">{t.created_at}</div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-bold ${
                      t.credits_delta > 0 ? 'text-emerald-600' : 'text-amber-700'
                    }`}
                  >
                    {t.credits_delta > 0 ? `+${t.credits_delta}` : t.credits_delta} Credits
                  </div>
                  <div className="text-[11px] text-slate-500">{money(t.amount_usd)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
