import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const FEATURED_SECOND_VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260514_135830_bb6491d1-9b66-4aec-9722-13b4dfe3fb46.mp4";

const FEATURED_THIRD_SPOTLIGHT = "lithos-spotlight";
const FEATURED_FOURTH_AXON = "axon-particles";

export async function GET() {
  try {
    const backgroundsDir = path.join(process.cwd(), "public", "Backgrounds");
    
    // Check if directory exists
    if (!fs.existsSync(backgroundsDir)) {
      return NextResponse.json({
        images: [FEATURED_SECOND_VIDEO, FEATURED_THIRD_SPOTLIGHT, FEATURED_FOURTH_AXON],
      });
    }

    // Read files in the directory
    const files = fs.readdirSync(backgroundsDir);
    
    // Filter out only image/video files and map them to their public paths
    const images = files
      .filter(file => /\.(png|jpe?g|webp|gif|mp4)$/i.test(file))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      .map(file => `/Backgrounds/${file}`);

    // Place the featured ambient video as the 2nd background in the 5th (gallery) theme
    images.splice(Math.min(1, images.length), 0, FEATURED_SECOND_VIDEO);
    // Place the Lithos dual-image cursor-spotlight reveal as the 3rd background
    images.splice(Math.min(2, images.length), 0, FEATURED_THIRD_SPOTLIGHT);
    // Place the AXON GPU particle + cursor fluid cloud as the 4th background
    images.splice(Math.min(3, images.length), 0, FEATURED_FOURTH_AXON);

    return NextResponse.json({ images });
  } catch (error) {
    console.error("Failed to read backgrounds directory:", error);
    return NextResponse.json(
      { error: "Failed to load backgrounds", images: [] },
      { status: 500 }
    );
  }
}
