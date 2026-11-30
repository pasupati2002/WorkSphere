
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      organizationName,
      name,
      email,
      password,
    } = body;

    if (
      typeof organizationName !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !organizationName.trim() ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "All fields are required.",
        },
        { status: 400 }
      );
    }

    const apiUrl = process.env.WORKSPHERE_API_URL;

    if (!apiUrl) {
      console.error("WORKSPHERE_API_URL is not configured.");

      return NextResponse.json(
        {
          success: false,
          message: "Registration service is not configured.",
        },
        { status: 500 }
      );
    }

    const backendResponse = await fetch(
      `${apiUrl}/api/auth/register-organization`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationName: organizationName.trim(),
          name: name.trim(),
          email: email.trim(),
          password,
        }),
        cache: "no-store",
      }
    );

    const data = await backendResponse.json();

    return NextResponse.json(data, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error("Organization registration API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to the registration service. Please try again.",
      },
      { status: 500 }
    );
  }
}
