import fs from "fs";
import path from "path";

export interface AdminCredentials {
  email: string;
  password: string;
  updatedAt?: string;
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "portfolio-data")
  : path.join(process.cwd(), "data");
const CREDENTIALS_FILE = path.join(DATA_DIR, "auth-credentials.json");

/**
 * Returns current admin credentials from persistent storage or .env fallback
 */
export async function getAdminCredentials(): Promise<AdminCredentials> {
  try {
    if (fs.existsSync(CREDENTIALS_FILE)) {
      const data = fs.readFileSync(CREDENTIALS_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (parsed.email && parsed.password) {
        return {
          email: parsed.email.trim().toLowerCase(),
          password: parsed.password,
          updatedAt: parsed.updatedAt,
        };
      }
    }
  } catch (error) {
    console.error("[AUTH-STORE] Error reading auth-credentials.json:", error);
  }

  // Fallback to environment variables or hardcoded admin defaults
  const email = (process.env.ADMIN_EMAIL || "iamsanskar92@gmail.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Sanskar@821042";

  return { email, password };
}

/**
 * Verifies if the provided email and password match admin credentials
 */
export async function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string
): Promise<boolean> {
  const current = await getAdminCredentials();
  const cleanEmail = (emailInput || "").trim().toLowerCase();
  return cleanEmail === current.email && passwordInput === current.password;
}

/**
 * Persists updated admin password to auth-credentials.json and updates process.env & .env.local
 */
export async function updateAdminPassword(newPassword: string): Promise<boolean> {
  try {
    const current = await getAdminCredentials();
    const updated: AdminCredentials = {
      email: current.email,
      password: newPassword,
      updatedAt: new Date().toISOString(),
    };

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(updated, null, 2), "utf-8");

    // Update in-memory runtime process.env
    process.env.ADMIN_PASSWORD = newPassword;

    // Try updating .env.local if present
    const envLocalPath = path.join(process.cwd(), ".env.local");
    if (fs.existsSync(envLocalPath)) {
      try {
        let content = fs.readFileSync(envLocalPath, "utf-8");
        if (content.includes("ADMIN_PASSWORD=")) {
          content = content.replace(/ADMIN_PASSWORD=.*(?:\r?\n|$)/, `ADMIN_PASSWORD=${newPassword}\n`);
        } else {
          content += `\nADMIN_PASSWORD=${newPassword}\n`;
        }
        fs.writeFileSync(envLocalPath, content, "utf-8");
      } catch (err) {
        console.warn("[AUTH-STORE] Could not update .env.local:", err);
      }
    }

    console.log("[AUTH-STORE] Admin password successfully updated and persisted.");
    return true;
  } catch (error) {
    console.error("[AUTH-STORE] Failed to update admin password:", error);
    return false;
  }
}
