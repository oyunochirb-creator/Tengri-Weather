import type { Metadata } from 'next';
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'cyrillic-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Tenger Weather — Улаанбаатарын агаарын чанар ба цаг агаарын хяналтын систем',
  description:
    'Улаанбаатар болон Монгол Улсын цаг агаарын урьдчилсан мэдээ, агаарын чанарын индекс (AQI), бодит газрын зураг болон эрүүл мэндийн зөвлөмжийн нэгдсэн систем.',
  openGraph: {
    title: 'Tenger Weather — Агаарын чанар ба цаг агаарын систем',
    description:
      'Улаанбаатарын агаарын бохирдлын хяналт, 7 хоногийн цаг агаарын урьдчилсан мэдээ болон бодит газрын зураг.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tenger Weather — Агаарын чанар ба цаг агаарын систем',
    description:
      'Улаанбаатарын агаарын бохирдлын хяналт, 7 хоногийн цаг агаарын урьдчилсан мэдээ болон бодит газрын зураг.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="mn"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Mongolian&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen antialiased selection:bg-primary selection:text-on-primary">
        {children}
      </body>
    </html>
  );
}
