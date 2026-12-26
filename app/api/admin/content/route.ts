import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { decrypt } from "@/lib/auth";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "portfolio-content.json");

function readContent() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("[CONTENT-API] Error reading content:", err);
  }
  return {};
}

function writeContent(data: any) {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("[CONTENT-API] Error writing content:", err);
    return false;
  }
}

// Helper to authenticate request
async function isAuthenticated() {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return false;
  const payload = await decrypt(session);
  return Boolean(payload && payload.user === "admin");
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const content = readContent();
  return NextResponse.json({ success: true, data: content });
}

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { section, data } = body;

    if (!section || data === undefined) {
      return NextResponse.json(
        { error: "Missing section or data in payload" },
        { status: 400 }
      );
    }

    const current = readContent();
    current[section] = data;
    current._lastUpdated = new Date().toISOString();

    const ok = writeContent(current);
    if (!ok) {
      return NextResponse.json({ error: "Failed to save content" }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: `Section '${section}' updated successfully!` });
  } catch (err) {
    console.error("[CONTENT-API] Error handling update:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
