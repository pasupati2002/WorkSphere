import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get(
    "worksphere_access_token"
  )?.value;

  const apiUrl = process.env.WORKSPHERE_API_URL;
  let serverRevoked = false;

  if (accessToken && apiUrl) {
    try {
      const backendResponse = await fetch(
        `${apiUrl}/api/auth/logout`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: "no-store",
        }
      );

      serverRevoked = backendResponse.ok;
    } catch {
      serverRevoked = false;
    }
  }

  const response = NextResponse.json({
    success: true,
    serverRevoked,
    message: serverRevoked
      ? "You have been logged out successfully."
      : "You have been signed out on this device. Server-side session revocation could not be confirmed.",
  });

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };

  response.cookies.set(
    "worksphere_access_token",
    "",
    cookieOptions
  );

  response.cookies.set(
    "worksphere_refresh_token",
    "",
    cookieOptions
  );

  return response;
}
