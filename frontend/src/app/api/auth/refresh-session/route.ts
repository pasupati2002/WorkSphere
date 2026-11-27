import { NextRequest, NextResponse } from "next/server";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

function clearAuthCookies(response: NextResponse) {
  response.cookies.set("worksphere_access_token", "", {
    ...cookieOptions,
    maxAge: 0,
  });

  response.cookies.set("worksphere_refresh_token", "", {
    ...cookieOptions,
    maxAge: 0,
  });
}

export async function GET(request: NextRequest) {
  const apiUrl = process.env.WORKSPHERE_API_URL;
  const refreshToken = request.cookies.get(
    "worksphere_refresh_token"
  )?.value;

  if (!apiUrl || !refreshToken) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const refreshResponse = await fetch(
      `${apiUrl}/api/auth/refresh`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      }
    );

    const refreshData = await refreshResponse.json().catch(() => null);

    if (
      !refreshResponse.ok ||
      typeof refreshData?.token !== "string" ||
      typeof refreshData?.refreshToken !== "string" ||
      !refreshData.token ||
      !refreshData.refreshToken
    ) {
      const response = NextResponse.redirect(
        new URL("/login", request.url)
      );

      clearAuthCookies(response);
      return response;
    }

    const verificationResponse = await fetch(
      `${apiUrl}/api/auth/me`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${refreshData.token}`,
        },
        cache: "no-store",
      }
    );

    if (!verificationResponse.ok) {
      const response = NextResponse.redirect(
        new URL("/login", request.url)
      );

      clearAuthCookies(response);
      return response;
    }

    const response = NextResponse.redirect(
      new URL("/", request.url)
    );

    response.cookies.set(
      "worksphere_access_token",
      refreshData.token,
      {
        ...cookieOptions,
        maxAge: 15 * 60,
      }
    );

    response.cookies.set(
      "worksphere_refresh_token",
      refreshData.refreshToken,
      {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60,
      }
    );

    return response;
  } catch {
    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }
}
