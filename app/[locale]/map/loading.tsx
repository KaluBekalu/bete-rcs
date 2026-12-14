// Map: full-bleed muted canvas with floating price-pill placeholders.
export default function Loading() {
  const pills = [
    { top: '22%', left: '30%' },
    { top: '38%', left: '58%' },
    { top: '52%', left: '38%' },
    { top: '64%', left: '66%' },
    { top: '30%', left: '72%' },
  ];
  return (
    <div className="-mx-4 -mb-24 h-[calc(100dvh-3.5rem-52px)]">
      <div className="relative h-full w-full animate-pulse bg-brand-50">
        {pills.map((p, i) => (
          <div
            key={i}
            className="absolute h-6 w-11 rounded-full bg-brand-100"
            style={{ top: p.top, left: p.left }}
          />
        ))}
      </div>
    </div>
  );
}
