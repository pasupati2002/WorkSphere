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

  if (!apiUrl) {
    return NextResponse.json(
      {
        success: false,
        message: "Authentication service is not configured.",
      },
      { status: 500 }
    );
  }

  let accessToken = request.cookies.get(
    "worksphere_access_token"
  )?.value;

  const refreshToken = request.cookies.get(
    "worksphere_refresh_token"
  )?.value;

  if (!accessToken) {
    if (!refreshToken) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not authenticated.",
        },
        { status: 401 }
      );
    }
  }

  try {
    let backendResponse: Response | null = null;

    if (accessToken) {
      backendResponse = await fetch(`${apiUrl}/api/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      if (backendResponse.ok) {
        const data = await backendResponse.json();

        return NextResponse.json(data);
      }

      if (
        backendResponse.status !== 401 &&
        backendResponse.status !== 403
      ) {
        const data = await backendResponse.json().catch(() => null);

        return NextResponse.json(
          {
            success: false,
            message:
              typeof data?.message === "string"
                ? data.message
                : "Unable to verify your session.",
          },
          { status: backendResponse.status }
        );
      }
    }

    if (!refreshToken) {
      const response = NextResponse.json(
        {
          success: false,
          message: "Your session has expired. Please sign in again.",
        },
        { status: 401 }
      );

      clearAuthCookies(response);
      return response;
    }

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
      const response = NextResponse.json(
        {
          success: false,
          message: "Your session has expired. Please sign in again.",
        },
        { status: 401 }
      );

      clearAuthCookies(response);
      return response;
    }

    accessToken = refreshData.token;

    const retryResponse = await fetch(`${apiUrl}/api/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const retryData = await retryResponse.json().catch(() => null);

    if (!retryResponse.ok || !retryData?.success || !retryData?.user) {
      const response = NextResponse.json(
        {
          success: false,
          message: "Unable to verify your refreshed session.",
        },
        { status: retryResponse.status || 401 }
      );

      clearAuthCookies(response);
      return response;
    }

    const response = NextResponse.json(retryData);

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
    return NextResponse.json(
      {
        success: false,
        message: "Unable to reach the authentication service.",
      },
      { status: 503 }
    );
  }
}
