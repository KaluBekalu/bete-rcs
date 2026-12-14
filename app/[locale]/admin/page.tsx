import { prisma } from '@/lib/db';

const DAY = 24 * 60 * 60 * 1000;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function dayBuckets(dates: Date[], days: number, now: number): number[] {
  const buckets = Array(days).fill(0);
  for (const d of dates) {
    const idx = days - 1 - Math.floor((now - d.getTime()) / DAY);
    if (idx >= 0 && idx < days) buckets[idx]++;
  }
  return buckets;
}

function Bars({ data, label }: { data: number[]; label: string }) {
  const max = Math.max(1, ...data);
  return (
    <div className="rounded-card border border-line bg-card p-4">
      <p className="pb-3 text-sm font-semibold">{label}</p>
      <div className="flex h-20 items-end gap-1">
        {data.map((v, i) => (
          <div
            key={i}
            title={String(v)}
            className="flex-1 rounded-t bg-brand-600/80"
            style={{ height: `${Math.max(4, (v / max) * 100)}%`, opacity: v === 0 ? 0.15 : 1 }}
          />
        ))}
      </div>
      <p className="pt-2 text-[10px] text-ink-soft">last 14 days → today</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-card border border-line bg-card p-4">
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="pt-0.5 text-xs text-ink-soft">{label}</p>
    </div>
  );
}

// Data loading lives outside the component so render stays pure.
async function loadStats() {
  const now = Date.now();
  const since14 = new Date(now - 14 * DAY);

  const [
    byStatus,
    userCount,
    verifiedCount,
    bannedCount,
    sums,
    reportedListings,
    recentListings,
    recentUsers,
    activeForHoods,
  ] = await Promise.all([
    prisma.listing.groupBy({ by: ['status'], _count: true }),
    prisma.user.count(),
    prisma.user.count({ where: { verifiedAt: { not: null } } }),
    prisma.user.count({ where: { bannedAt: { not: null } } }),
    prisma.listing.aggregate({ _sum: { viewCount: true, contactCount: true } }),
    prisma.report.groupBy({ by: ['listingId'], _count: true }),
    prisma.listing.findMany({
      where: { createdAt: { gte: since14 } },
      select: { createdAt: true },
    }),
    prisma.user.findMany({ where: { createdAt: { gte: since14 } }, select: { createdAt: true } }),
    prisma.listing.findMany({
      where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
      select: { neighborhood: true, priceEtb: true },
    }),
  ]);

  const statusCount = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;

  const hoods = new Map<string, number[]>();
  for (const l of activeForHoods) {
    hoods.set(l.neighborhood, [...(hoods.get(l.neighborhood) ?? []), l.priceEtb]);
  }
  const topHoods = [...hoods.entries()]
    .map(([name, prices]) => ({ name, count: prices.length, median: median(prices) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    statusCount,
    userCount,
    verifiedCount,
    bannedCount,
    sums,
    reportedCount: reportedListings.length,
    listingBars: dayBuckets(recentListings.map((l) => l.createdAt), 14, now),
    userBars: dayBuckets(recentUsers.map((u) => u.createdAt), 14, now),
    topHoods,
  };
}

export default async function AdminOverviewPage() {
  const {
    statusCount,
    userCount,
    verifiedCount,
    bannedCount,
    sums,
    reportedCount,
    listingBars,
    userBars,
    topHoods,
  } = await loadStats();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Active listings" value={statusCount('ACTIVE')} />
        <Stat label="Rented" value={statusCount('RENTED')} />
        <Stat label="Hidden" value={statusCount('HIDDEN')} />
        <Stat label="Reported (pending)" value={reportedCount} />
        <Stat label="Users" value={userCount} />
        <Stat label="Verified users" value={verifiedCount} />
        <Stat label="Banned" value={bannedCount} />
        <Stat
          label="Views / contacts"
          value={`${sums._sum.viewCount ?? 0} / ${sums._sum.contactCount ?? 0}`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Bars data={listingBars} label="New listings" />
        <Bars data={userBars} label="New users" />
      </div>

      <div className="rounded-card border border-line bg-card p-4">
        <p className="pb-2 text-sm font-semibold">Top neighborhoods (active listings)</p>
        <table className="w-full text-sm">
          <tbody>
            {topHoods.map((h) => (
              <tr key={h.name} className="border-t border-line/60">
                <td className="py-1.5">{h.name}</td>
                <td className="py-1.5 text-right text-ink-soft">{h.count}</td>
                <td className="py-1.5 text-right text-ink-soft">
                  ETB {h.median.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
