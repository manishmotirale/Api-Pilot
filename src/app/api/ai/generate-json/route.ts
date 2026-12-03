import { NextRequest, NextResponse } from "next/server";
import { generateJsonBody, generateSmartJsonBody } from "@/lib/ai-agents";
import { currentUser } from "@/modules/authentication/actions";

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { prompt, method, endpoint, context, existingSchema } = body;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 },
      );
    }

    const result = existingSchema
      ? await generateSmartJsonBody({
          prompt,
          method,
          endpoint,
          context,
          existingSchema,
        })
      : await generateJsonBody({
          prompt,
          method,
          endpoint,
          context,
        });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to generate JSON body" },
        { status: 500 },
      );
    }

    return NextResponse.json(result.data);
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
