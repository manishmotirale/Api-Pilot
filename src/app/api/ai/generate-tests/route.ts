import { NextRequest, NextResponse } from "next/server";
import { generateAssertionsForRequest } from "@/lib/ai-agents";
import { currentUser } from "@/modules/authentication/actions";

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { method, url, status, headers, responseBody } = body;

    if (!method || !url) {
      return NextResponse.json(
        { error: "Method and URL are required" },
        { status: 400 },
      );
    }

    const result = await generateAssertionsForRequest({
      method,
      url,
      status,
      headers,
      body: responseBody,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to generate assertions" },
        { status: 500 },
      );
    }

    return NextResponse.json(result.data);
  } catch (err) {
    console.error("AI generate-tests error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
