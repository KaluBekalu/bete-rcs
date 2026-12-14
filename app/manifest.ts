import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Bete — ቤቴ',
    short_name: 'Bete',
    description: 'Homes for rent in Addis Ababa',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf8f4',
    theme_color: '#0e7a4a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
