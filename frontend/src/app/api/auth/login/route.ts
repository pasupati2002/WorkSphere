import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("organizationId" in body) ||
      !("email" in body) ||
      !("password" in body)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Organization ID, email, and password are required.",
        },
        { status: 400 }
      );
    }

    const { organizationId, email, password } = body;

    if (
      typeof organizationId !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !organizationId.trim() ||
      !email.trim() ||
      !password
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide valid login details.",
        },
        { status: 400 }
      );
    }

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

    const backendResponse = await fetch(
      `${apiUrl}/api/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationId,
          email: email.trim(),
          password,
        }),
        cache: "no-store",
      }
    );

    const data = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            typeof data?.message === "string"
              ? data.message
              : "Login failed. Please check your credentials.",
        },
        { status: backendResponse.status }
      );
    }

    if (
      typeof data?.token !== "string" ||
      typeof data?.refreshToken !== "string" ||
      !data.token ||
      !data.refreshToken ||
      !data.user
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "The authentication service returned an invalid response.",
        },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: data.message || "Login successful.",
      user: data.user,
    });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };

    response.cookies.set(
      "worksphere_access_token",
      data.token,
      {
        ...cookieOptions,
        maxAge: 15 * 60,
      }
    );

    response.cookies.set(
      "worksphere_refresh_token",
      data.refreshToken,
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
