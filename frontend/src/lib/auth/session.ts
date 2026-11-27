
import { cookies } from "next/headers";

export type AuthenticatedUser = {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "manager" | "member";
  created_at?: string;
};

type SessionResponse = {
  success: boolean;
  user?: AuthenticatedUser;
};

export async function getSession(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("worksphere_access_token")?.value;

  if (!token) {
    return null;
  }

  const apiUrl = process.env.WORKSPHERE_API_URL;

  if (!apiUrl) {
    console.error("WorkSphere API URL is not configured.");
    return null;
  }

  try {
    const response = await fetch(`${apiUrl}/api/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as SessionResponse;

    if (!data.success || !data.user) {
      return null;
    }

    return data.user;
  } catch {
    console.error("Unable to verify the WorkSphere session.");
    return null;
  }
}
