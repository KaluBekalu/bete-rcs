'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

type Img = { id: string; url: string };

// `subject` gives screen readers context ("2bd Apartment · Gerji"); the
// per-photo counter is appended here.
export function Gallery({ images, subject }: { images: Img[]; subject?: string }) {
  const t = useTranslations('listing');
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={onScroll}
        className="snap-gallery flex overflow-x-auto"
        aria-label="photos"
      >
        {images.map((img, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={img.id}
            src={img.url}
            alt={[subject, t('photoAlt', { n: i + 1, total: images.length })]
              .filter(Boolean)
              .join(' — ')}
            width={800}
            height={600}
            loading={i === 0 ? 'eager' : 'lazy'}
            className="aspect-[4/3] w-full flex-none bg-brand-50 object-cover"
          />
        ))}
      </div>
      {images.length > 1 && (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === active ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
