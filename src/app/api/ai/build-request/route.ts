import { NextRequest, NextResponse } from "next/server";
import { buildRequestFromPrompt } from "@/lib/ai-agents";
import { currentUser } from "@/modules/authentication/actions";

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { prompt, workspaceName } = body;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 },
      );
    }

    const result = await buildRequestFromPrompt({
      prompt: prompt.trim(),
      workspaceName,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to build request" },
        { status: 500 },
      );
    }

    return NextResponse.json(result.data);
  } catch (error) {
    console.error("AI build-request error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
