import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import DashboardClient from "./DashboardClient";

export const instant = false;

export default async function Home() {
  const user = await getSession();

  if (!user) {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get(
      "worksphere_refresh_token"
    )?.value;

    if (refreshToken) {
      redirect("/api/auth/refresh-session");
    }

    redirect("/login");
  }

  return <DashboardClient />;
}
