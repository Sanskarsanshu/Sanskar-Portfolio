import { getSession } from "@/app/actions/auth";
import CorbelDashboard from "@/components/ui/corbel-sales-dashboard";
import { SITE_CONFIG } from "@/lib/config";

export default async function AdminDashboard() {
  const session = await getSession();

  return (
    <CorbelDashboard
      storeName="Sanskar Studio"
      ownerName="Sanskar"
      ownerEmail={session?.email || SITE_CONFIG.email}
      palette="pastel"
      theme="dark"
    />
  );
}
