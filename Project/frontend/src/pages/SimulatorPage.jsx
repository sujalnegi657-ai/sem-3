import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator, Info, Sparkles } from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import { simulateSavings } from '../utils/calculations.js';
import { formatINR, formatINRCompact } from '../utils/formatters.js';

const PRESETS = {
  daily: [50, 100, 200, 500],
  weekly: [500, 1000, 2000, 5000],
  monthly: [1000, 2500, 5000, 10000],
};

export default function SimulatorPage() {
  const [frequency, setFrequency] = useState('daily');
  const [amount, setAmount] = useState(100);

  const sliderMax = frequency === 'daily' ? 2000 : frequency === 'weekly' ? 10000 : 50000;
  const sliderStep = frequency === 'daily' ? 10 : frequency === 'weekly' ? 100 : 500;

  const result = useMemo(() => simulateSavings(amount, frequency), [amount, frequency]);

  const handleFrequencyChange = (next) => {
    setFrequency(next);
    if (next === 'daily') setAmount(100);
    if (next === 'weekly') setAmount(1000);
    if (next === 'monthly') setAmount(3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Savings Simulator
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Instant what-if calculator — see how small regular savings grow over time.
          </p>
        </div>
        <Badge tone="brand" className="self-start sm:self-auto px-3 py-1 text-xs">
          <Sparkles className="h-3.5 w-3.5" /> Simulated Only • Instant
        </Badge>
      </div>

      {/* Clear disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs sm:text-sm text-indigo-900">
        <Info className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
        <p>
          <strong>Simulation Mode:</strong> Figures shown below are instant projections and are{' '}
          <strong>not saved to your database</strong>. To log real savings, go to{' '}
          <strong>Savings Goals</strong> and use <em>Add Money</em>.
        </p>
      </div>

      {/* Interactive controls */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Choose Your Saving Habit</h2>
              <p className="text-xs text-slate-500">Switch between daily, weekly, or monthly</p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {['daily', 'weekly', 'monthly'].map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => handleFrequencyChange(freq)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition-all ${
                  frequency === freq
                    ? 'bg-white text-brand-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {freq}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-end justify-between gap-4">
              <label htmlFor="sim-amount" className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Amount saved every {frequency === 'daily' ? 'day' : frequency === 'weekly' ? 'week' : 'month'}
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-bold text-slate-400">₹</span>
                <input
                  id="sim-amount"
                  type="number"
                  min="0"
                  max="1000000"
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-32 rounded-xl border border-brand-200 bg-brand-50/40 px-3 py-1.5 text-right text-2xl font-extrabold text-brand-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                />
              </div>
            </div>

            <input
              type="range"
              min="0"
              max={sliderMax}
              step={sliderStep}
              value={Math.min(sliderMax, amount)}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full kp-slider"
              aria-label="Savings amount slider"
            />

            <div className="flex flex-wrap gap-2">
              {PRESETS[frequency].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    Number(amount) === val
                      ? 'bg-brand-700 text-white'
                      : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                  }`}
                >
                  {formatINR(val, { whole: true })} / {frequency === 'daily' ? 'day' : frequency === 'weekly' ? 'wk' : 'mo'}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl kp-gradient-hero p-6 text-white shadow-glow">
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-200">
              Projected 1-Year Total
            </p>
            <p className="mt-2 text-4xl font-extrabold tabular-nums">
              {formatINR(result.milestones[4].total, { whole: true })}
            </p>
            <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-purple-200">Daily eq.</p>
                <p className="font-bold tabular-nums mt-0.5">
                  {formatINR(result.dailyEquivalent, { whole: true })}
                </p>
              </div>
              <div>
                <p className="text-purple-200">Weekly eq.</p>
                <p className="font-bold tabular-nums mt-0.5">
                  {formatINR(result.weeklyEquivalent, { whole: true })}
                </p>
              </div>
              <div>
                <p className="text-purple-200">Monthly eq.</p>
                <p className="font-bold tabular-nums mt-0.5">
                  {formatINR(result.monthlyEquivalent, { whole: true })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Milestone cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {result.milestones.map((m) => (
          <Card key={m.label} hover className="p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-700">{m.label}</p>
            <p className="text-[11px] text-slate-400">{m.subtitle}</p>
            <p className="mt-2 text-xl font-extrabold text-slate-900 tabular-nums">
              {formatINR(m.total, { whole: true })}
            </p>
          </Card>
        ))}
      </div>

      {/* Growth Chart */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-slate-900">Projected Savings Growth</h2>
        <p className="text-xs text-slate-500 mb-4">
          Linear projection over 12 months (without interest)
        </p>
        <div className="h-[290px] w-full">
          <ResponsiveContainer>
            <AreaChart data={result.chartData} margin={{ top: 10, right: 16, left: -4, bottom: 0 }}>
              <defs>
                <linearGradient id="simGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={formatINRCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val) => [formatINR(val, { whole: true }), 'Simulated Total']}
                contentStyle={{
                  borderRadius: '12px',
                  borderColor: '#E2E8F0',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#simGrowthGrad)"
                dot={{ r: 4, fill: '#059669', strokeWidth: 2, stroke: '#fff' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
