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

function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string
) {
  response.cookies.set("worksphere_access_token", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60,
  });

  response.cookies.set("worksphere_refresh_token", refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function proxyApiRequest(
  request: NextRequest,
  backendPath: string
): Promise<NextResponse> {
  const apiUrl = process.env.WORKSPHERE_API_URL?.replace(/\/+$/, "");

  if (!apiUrl) {
    return NextResponse.json(
      { success: false, message: "API service is not configured." },
      { status: 500 }
    );
  }

  let accessToken = request.cookies.get("worksphere_access_token")?.value;
  const refreshToken = request.cookies.get("worksphere_refresh_token")?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      { success: false, message: "You are not authenticated." },
      { status: 401 }
    );
  }

  const method = request.method;
  const requestBody =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.text();

  const targetUrl = `${apiUrl}${backendPath}${request.nextUrl.search}`;

  try {
    let backendResponse: Response | null = null;
    let refreshedTokens: { token: string; refreshToken: string } | null = null;

    const sendRequest = (token: string) =>
      fetch(targetUrl, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(request.headers.get("content-type")
            ? { "Content-Type": request.headers.get("content-type")! }
            : {}),
        },
        body: requestBody,
        cache: "no-store",
      });

    if (accessToken) {
      backendResponse = await sendRequest(accessToken);
    }

    if (
      !backendResponse ||
      backendResponse.status === 401
    ) {
      if (!refreshToken) {
        const response = NextResponse.json(
          { success: false, message: "Your session has expired. Please sign in again." },
          { status: 401 }
        );
        clearAuthCookies(response);
        return response;
      }

      const refreshResponse = await fetch(`${apiUrl}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });

      const refreshData = await refreshResponse.json().catch(() => null);

      if (
        !refreshResponse.ok ||
        typeof refreshData?.token !== "string" ||
        typeof refreshData?.refreshToken !== "string" ||
        !refreshData.token ||
        !refreshData.refreshToken
      ) {
        const response = NextResponse.json(
          { success: false, message: "Your session has expired. Please sign in again." },
          { status: 401 }
        );
        clearAuthCookies(response);
        return response;
      }

      accessToken = refreshData.token;
      refreshedTokens = {
        token: refreshData.token,
        refreshToken: refreshData.refreshToken,
      };

      backendResponse = await sendRequest(refreshData.token);
    }

    const responseBody = await backendResponse.text();
    const response = new NextResponse(responseBody, {
      status: backendResponse.status,
      headers: {
        "Content-Type":
          backendResponse.headers.get("content-type") ?? "application/json",
      },
    });

    if (refreshedTokens) {
      setAuthCookies(response, refreshedTokens.token, refreshedTokens.refreshToken);
    }

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to reach the API service." },
      { status: 503 }
    );
  }
}
