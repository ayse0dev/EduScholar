import { ArrowUpRight, BriefcaseBusiness, Clock3, HandCoins, WalletCards } from 'lucide-react';

type Tone = 'primary' | 'success' | 'warning' | 'info';

const iconMap = { primary: HandCoins, success: WalletCards, warning: Clock3, info: BriefcaseBusiness };

export function StatsCards() {
  const stats: { label: string; value: string; detail: string; tone: Tone }[] = [
    { label: 'Total Aid', value: '₱0', detail: '0 active grants', tone: 'primary' },
    { label: 'Pending Disbursements', value: '₱0', detail: '0 transactions pending', tone: 'warning' },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
      {stats.map((stat) => {
        const Icon = iconMap[stat.tone];
        return (
          <div key={stat.label} className="rounded-[var(--gs-radius)] border border-border bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)]">
            <div className="mb-5 flex items-center justify-between">
              <div
                className={`rounded-[var(--gs-radius-sm)] p-2.5 ${
 stat.tone === 'primary'
                    ? 'bg-[var(--brand-soft)] text-primary'
                    : stat.tone === 'success'
                    ? 'bg-[var(--ok-soft)] text-success'
                    : stat.tone === 'warning'
                    ? 'bg-[var(--warn-soft)] text-warning'
                    : 'bg-[var(--brand-soft)] text-info'
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-[var(--ink-soft)]" />
            </div>
            <p className="text-sm text-[var(--ink-soft)]">{stat.label}</p>
            <p className="mt-1 font-heading text-2xl font-bold">{stat.value}</p>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">{stat.detail}</p>
          </div>
        );
      })}
    </div>
  );
}
