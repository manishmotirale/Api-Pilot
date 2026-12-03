import { NextRequest, NextResponse } from "next/server";
import { suggestRequestName } from "@/lib/ai-agents";
import { currentUser } from "@/modules/authentication/actions";

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { workspaceName, method, url, description } = body;

    if (!workspaceName || !method) {
      return NextResponse.json(
        { error: "Workspace name and method are required" },
        { status: 400 },
      );
    }

    const result = await suggestRequestName({
      workspaceName,
      method,
      url,
      description,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to suggest request names" },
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
