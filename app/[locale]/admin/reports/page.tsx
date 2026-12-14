import { prisma } from '@/lib/db';
import { Link } from '@/i18n/navigation';
import { AdminReportActions } from '@/components/admin/AdminReportActions';

export default async function AdminReportsPage() {
  const reported = await prisma.listing.findMany({
    where: { reports: { some: {} } },
    include: {
      reports: { orderBy: { createdAt: 'desc' } },
      owner: { select: { name: true, phone: true } },
      images: { orderBy: { order: 'asc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  });

  if (reported.length === 0) {
    return (
      <div className="rounded-card border border-line bg-card px-6 py-14 text-center">
        <p className="text-sm text-ink-soft">No reported listings. 🎉</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reported.map((l) => {
        const reasons = l.reports.reduce<Record<string, number>>((acc, r) => {
          acc[r.reason] = (acc[r.reason] ?? 0) + 1;
          return acc;
        }, {});
        return (
          <div key={l.id} className="rounded-card border border-line bg-card p-3">
            <Link href={`/listing/${l.id}`} className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={l.images[0]?.thumbUrl ?? l.images[0]?.url ?? '/seed/facade-0.svg'}
                alt=""
                className="h-14 w-[70px] flex-none rounded-lg bg-brand-50 object-cover"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  ETB {l.priceEtb.toLocaleString()}/mo · {l.neighborhood}
                </p>
                <p className="text-xs text-ink-soft">
                  {l.owner.name} ({l.owner.phone}) · status {l.status}
                </p>
              </div>
            </Link>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {Object.entries(reasons).map(([reason, count]) => (
                <span
                  key={reason}
                  className="rounded-full bg-red-50 dark:bg-red-950/50 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
                >
                  {reason} ×{count}
                </span>
              ))}
            </div>
            <AdminReportActions listingId={l.id} />
          </div>
        );
      })}
    </div>
  );
}
