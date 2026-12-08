import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
});

const description =
  "Turn the chaos of your year into a beautiful, personal story. Stories of the Year gathers the moments that mattered and shapes them into chapters worth keeping.";

export const metadata: Metadata = {
  title: "Stories of the Year — Your year, beautifully told",
  description,
  metadataBase: new URL("https://stories-of-the-year.netlify.app"),
  openGraph: {
    title: "Stories of the Year",
    description,
    type: "website",
    siteName: "Stories of the Year",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stories of the Year",
    description,
  },
};

// Runs before first paint: dark by default, honouring a saved choice.
const themeScript = `(function(){try{var t=localStorage.getItem('soty-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}else{document.documentElement.classList.add('dark');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${inter.variable} ${fraunces.variable} min-h-screen bg-[#faf7f2] font-sans text-zinc-900 antialiased dark:bg-[#0b0a08] dark:text-zinc-100`}
      >
        {children}
      </body>
    </html>
  );
}
