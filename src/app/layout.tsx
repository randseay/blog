import { Analytics } from '@vercel/analytics/next';
import type { Metadata } from 'next';
import { Inter, Roboto_Serif, Source_Code_Pro } from 'next/font/google';

import Providers from './providers';
import { pageMetadata, SITE } from './site';

import BackToTop from '@components/BackToTop';
import Header from '@components/Header';
import Wizard from '@components/Wizard';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  variable: '--font-source-code-pro',
});

const robotoSerif = Roboto_Serif({
  subsets: ['latin'],
  variable: '--font-roboto-serif',
});

export const metadata: Metadata = {
  ...pageMetadata({ path: '/' }),
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  // Large image cards; X falls back to the Open Graph tags for the rest.
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${sourceCodePro.variable} ${robotoSerif.variable}`}
    >
      <body
        key="blog"
        className="bg-gray-100 text-gray-800 transition duration-300 dark:bg-gray-900 dark:text-white"
      >
        <Providers>
          <div className="w-full border-b border-gray-300 dark:border-gray-700">
            <Header />
          </div>
          {children}
          <BackToTop />
          <Wizard />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
