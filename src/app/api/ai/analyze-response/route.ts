import { NextRequest, NextResponse } from "next/server";
import { analyzeApiResponse } from "@/lib/ai-agents";
import { currentUser } from "@/modules/authentication/actions";

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { method, url, status, statusText, duration, headers, responseBody, error } =
      body;

    if (!method || !url) {
      return NextResponse.json(
        { error: "Method and URL are required" },
        { status: 400 },
      );
    }

    const result = await analyzeApiResponse({
      method,
      url,
      status,
      statusText,
      duration,
      headers,
      body: responseBody,
      error,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to analyze response" },
        { status: 500 },
      );
    }

    return NextResponse.json(result.data);
  } catch (err) {
    console.error("AI analyze-response error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
