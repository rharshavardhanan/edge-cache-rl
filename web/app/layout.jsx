import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const title = "Edge Cache RL";
const description =
  "An undergraduate project asking whether a cache can learn its own eviction rule. Four policies, 150,000 requests, and an honest account of what two seeds can and cannot prove.";

export const metadata = {
  title: `${title}: can a cache learn what to keep?`,
  description,
  authors: [{ name: "Harshavardhanan R" }],
  keywords: [
    "cache replacement",
    "reinforcement learning",
    "LRU",
    "LFU",
    "edge caching",
    "eviction policy",
  ],
  openGraph: {
    title: `${title}: can a cache learn what to keep?`,
    description,
    type: "article",
  },
};

const themeScript = `
(function(){try{
  var s = localStorage.getItem('ecrl-theme');
  if (s === 'light' || s === 'dark') { document.documentElement.dataset.theme = s; return; }
  if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    document.documentElement.dataset.theme = 'light';
  }
}catch(e){}})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        {children}
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
