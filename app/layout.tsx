import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter_Tight, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import CustomCursor from "@/components/CustomCursor";
import FrozenBackground from "@/components/FrozenBackground";
import ScrollProgress from "@/components/ScrollProgress";
import MagneticTargets from "@/components/MagneticTargets";
import { SlideshowBackground } from "@/components/SlideshowBackground";
import SeasonProvider, {
  SEASON_BOOT_SCRIPT,
} from "@/components/SeasonProvider";
import LanguageProvider, {
  LANG_BOOT_SCRIPT,
} from "@/components/LanguageProvider";
import { TubesCursorProvider } from "@/components/TubesCursorProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sanskar — Full Stack Developer",
  description:
    "Portfolio of Sanskar — Full Stack Developer & Systems Engineer. 3D interactive web experiences built with Next.js and React Three Fiber.",
  authors: [{ name: "Sanskar" }],
  openGraph: {
    title: "Sanskar — Full Stack Developer",
    description:
      "Portfolio with interactive 3D scene. Next.js, React Three Fiber, Full Stack Engineering.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sanskar — Full Stack Developer",
    description:
      "Portfolio with interactive 3D scene. Next.js, React Three Fiber, Full Stack Engineering.",
  },
};

export const viewport: Viewport = {
  themeColor: "#060e1c",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${interTight.variable} ${ibmPlexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Run synchronously before hydration to apply the user's stored
            season + language — avoids a flash of the default values. */}
        <script dangerouslySetInnerHTML={{ __html: SEASON_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANG_BOOT_SCRIPT }} />
      </head>
      <body
        className="min-h-full flex flex-col"
        suppressHydrationWarning
      >
        <LanguageProvider>
          <SeasonProvider>
            <TubesCursorProvider>
              <FrozenBackground />
              <SlideshowBackground />
              <ScrollProgress />
              {children}
              <CustomCursor />
              <MagneticTargets />
            </TubesCursorProvider>
          </SeasonProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
