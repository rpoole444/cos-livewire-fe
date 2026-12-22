import { Html, Head, Main, NextScript } from 'next/document';
import { THEME_BOOTSTRAP } from '@/components/ThemeProvider';

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <meta name="theme-color" content="#F7F5EF" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#111815" media="(prefers-color-scheme: dark)" />
        <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png" />
        <link rel="icon" type="image/png" sizes="128x128" href="/favicon-128.png" />
        <link rel="apple-touch-icon" sizes="256x256" href="/favicon-256.png" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Lato:ital,wght@0,400;0,700;0,900;1,400&display=swap"
          rel="stylesheet"
        />
      </Head>
      <body className="bg-canvas text-foreground">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
