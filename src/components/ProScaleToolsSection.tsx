import { useEffect, useState } from 'react';
import { PhoneCall, CreditCard, FileText, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';

interface ProInvoice {
  id: number;
  customer_email: string;
  job_title: string;
  amount_usd: number;
  financing_requested: number;
  platform_spread_usd: number;
  invoice_ref: string;
  status: 'sent' | 'paid';
}

export function ProScaleToolsSection({ onChanged }: { onChanged?: () => void }) {
  const [aiActive, setAiActive] = useState(false);
  const [tradeCard, setTradeCard] = useState('');
  const [invoices, setInvoices] = useState<ProInvoice[]>([]);
  const [custEmail, setCustEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [financing, setFinancing] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    api<{ ai_receptionist_active: boolean; trade_card_number: string; invoices: ProInvoice[] }>(
      '/api/pros/me/scale-tools'
    )
      .then((res) => {
        setAiActive(res.ai_receptionist_active);
        setTradeCard(res.trade_card_number);
        setInvoices(res.invoices || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggleAi = async () => {
    const res = await api<{ ai_receptionist_active: boolean }>('/api/pros/ai-receptionist/toggle', {
      method: 'POST',
    });
    setAiActive(res.ai_receptionist_active);
    setMsg(
      res.ai_receptionist_active
        ? 'AI Missed-Call & SMS Receptionist ($119/mo) activated!'
        : 'AI Receptionist paused.'
    );
    onChanged?.();
  };

  const handleActivateCard = async () => {
    const res = await api<{ trade_card_number: string }>('/api/pros/trade-card/activate', {
      method: 'POST',
    });
    setTradeCard(res.trade_card_number);
    setMsg(`ContiList Trade Supply Card issued: ${res.trade_card_number} (5% wholesale discount)!`);
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await api<{ invoice: ProInvoice }>('/api/pros/invoices', {
        method: 'POST',
        body: JSON.stringify({
          customer_email: custEmail,
          job_title: jobTitle,
          amount_usd: Number(amount),
          financing_requested: financing,
        }),
      });
      setCustEmail('');
      setJobTitle('');
      setAmount('');
      setFinancing(false);
      setMsg(`Invoice ${res.invoice.invoice_ref} created & ready for card / BNPL payment!`);
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not create invoice.');
    }
  };

  const handleMarkPaid = async (id: number) => {
    await api(`/api/pros/invoices/${id}/mark-paid`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-4">
      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      {/* AI Receptionist + Trade Supply Rebate Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-amber-400 mb-1">
              <PhoneCall className="w-3.5 h-3.5" /> AI Missed-Call & SMS Receptionist ($119/mo)
            </div>
            <h3 className="font-display font-bold text-base">
              Never Miss a Call While on a Job Site
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Dedicated 24/7 ContiList AI phone number answers missed calls, collects job details,
              and texts qualified leads straight to your phone.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleAi}
            className={`w-fit px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              aiActive
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            {aiActive ? '✓ Active ($119/mo) — Pause' : 'Activate AI Receptionist ($119/mo)'}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-blue-700 mb-1">
              <CreditCard className="w-3.5 h-3.5" /> ContiList Trade Supply & Parts Rebate Card
            </div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Save 5% at Local Plumbing, HVAC & Auto Parts Suppliers
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Show your verified ContiList Trade Card at participating supply counters for instant
              wholesale pricing.
            </p>
            {tradeCard && (
              <div className="mt-2 px-3 py-1.5 rounded-lg bg-slate-900 text-emerald-400 font-mono text-xs font-bold w-fit">
                {tradeCard}
              </div>
            )}
          </div>
          {!tradeCard && (
            <button
              type="button"
              onClick={handleActivateCard}
              className="w-fit px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Issue Free Trade Supply Card
            </button>
          )}
        </div>
      </div>

      {/* Pro Invoicing, Card Payments & Homeowner Financing (BNPL) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-emerald-700 mb-1">
            <FileText className="w-3.5 h-3.5" /> Pro Invoicing & Homeowner Job Financing (BNPL)
          </div>
          <h3 className="font-display font-bold text-base text-slate-900">
            Send Branded ContiList Invoices & Offer Monthly Financing
          </h3>
          <p className="text-xs text-slate-500">
            Close more $3,000–$25,000 furnace, roofing, and auto repair jobs by letting homeowners
            split payments monthly.
          </p>
        </div>

        <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="email"
            required
            value={custEmail}
            onChange={(e) => setCustEmail(e.target.value)}
            placeholder="Customer email"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            required
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Job title (e.g. Furnace Install)"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="number"
            min={25}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount USD"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Send Invoice
          </button>
        </form>

        <label className="flex items-center gap-2 text-xs font-semibold text-blue-700 cursor-pointer">
          <input
            type="checkbox"
            checked={financing}
            onChange={(e) => setFinancing(e.target.checked)}
          />
          <Sparkles className="w-3.5 h-3.5" /> Include Monthly Homeowner Financing (BNPL) option on
          this invoice
        </label>

        {invoices.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-slate-800 mr-2">{inv.invoice_ref}</span>
                  <strong>{inv.job_title}</strong> ({inv.customer_email}) — $
                  {Number(inv.amount_usd).toFixed(2)}
                  {inv.financing_requested ? (
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px] font-bold">
                      BNPL Enabled
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      inv.status === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {inv.status}
                  </span>
                  {inv.status !== 'paid' && (
                    <button
                      type="button"
                      onClick={() => handleMarkPaid(inv.id)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
