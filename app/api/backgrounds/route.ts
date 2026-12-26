import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const FEATURED_SECOND_VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260514_135830_bb6491d1-9b66-4aec-9722-13b4dfe3fb46.mp4";

const FEATURED_THIRD_SPOTLIGHT = "lithos-spotlight";
const FEATURED_FOURTH_AXON = "axon-particles";

// Static manifest of assets in `public/Backgrounds/` so Vercel Serverless Functions
// never need to bundle 50MB+ of static media just to list filenames.
const STATIC_BACKGROUND_FILES = [
  "Back0.mp4",
  "Back1.png",
  "Back2.jpg",
  "Back3.jpg",
  "Back4.jpg",
  "Back5.jpg",
  "Back6.jpg",
  "Back7.jpg",
  "Back8.png",
  "Back9.png",
  "Back10.jpg",
  "Back11.jpg",
  "Back12.png",
  "Back13.jpg",
  "Back14.jpg",
  "Back15.jpg",
  "Back16.jpg",
  "Back17.jpg",
  "Back18.jpg",
  "Back19.jpg",
  "Back20.png",
  "Back21.jpg",
  "Back22.jpg",
  "Back23.jpg",
  "Back24.jpg",
  "Back25.jpg",
];

function getLocalBackgroundFiles(): string[] {
  // On Vercel, `public/` is served from the Edge CDN and excluded from function traces.
  if (process.env.VERCEL) {
    return STATIC_BACKGROUND_FILES;
  }

  try {
    const dirSegments = ["public", "Backgrounds"];
    const backgroundsDir = path.join(process.cwd(), ...dirSegments);
    if (!fs.existsSync(backgroundsDir)) {
      return STATIC_BACKGROUND_FILES;
    }
    const files = fs
      .readdirSync(backgroundsDir)
      .filter((file) => /\.(png|jpe?g|webp|gif|mp4)$/i.test(file))
      .sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
      );
    return files.length > 0 ? files : STATIC_BACKGROUND_FILES;
  } catch {
    return STATIC_BACKGROUND_FILES;
  }
}

export async function GET() {
  try {
    const images = getLocalBackgroundFiles().map((file) => `/Backgrounds/${file}`);

    // Place the featured ambient video as the 2nd background in the 5th (gallery) theme
    images.splice(Math.min(1, images.length), 0, FEATURED_SECOND_VIDEO);
    // Place the Lithos dual-image cursor-spotlight reveal as the 3rd background
    images.splice(Math.min(2, images.length), 0, FEATURED_THIRD_SPOTLIGHT);
    // Place the AXON GPU particle + cursor fluid cloud as the 4th background
    images.splice(Math.min(3, images.length), 0, FEATURED_FOURTH_AXON);

    return NextResponse.json({ images });
  } catch (error) {
    console.error("Failed to build backgrounds list:", error);
    return NextResponse.json(
      { error: "Failed to load backgrounds", images: [] },
      { status: 500 }
    );
  }
}
