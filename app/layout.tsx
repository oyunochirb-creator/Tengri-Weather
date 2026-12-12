import type { Metadata } from 'next';
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Noto_Sans_Mongolian,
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

const notoSansMongolian = Noto_Sans_Mongolian({
  subsets: ['mongolian'],
  weight: '400',
  variable: '--font-mongolian',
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
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} ${notoSansMongolian.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning className="min-h-screen antialiased selection:bg-primary selection:text-on-primary">
        {children}
      </body>
    </html>
  );
}
