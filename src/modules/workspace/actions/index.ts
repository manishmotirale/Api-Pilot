"use server";

import db from "@/lib/db";
import { currentUser } from "@/modules/authentication/actions";
import { MEMBER_ROLE } from "../../../../prisma/generated/enums";

export const initializeWorkspace = async () => {
  const user = await currentUser();

  if (!user) {
    return {
      success: false,
      error: "User not found",
    };
  }

  try {
    const workspace = await db.workspace.upsert({
      where: {
        name_ownerId: {
          ownerId: user.id,
          name: "Personal Workspace",
        },
      },
      update: {},
      create: {
        name: "Personal Workspace",
        description: "Default workspace for personal use",
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: MEMBER_ROLE.ADMIN,
          },
        },
      },
      include: {
        members: true,
      },
    });

    return {
      success: true,
      workspace,
    };
  } catch (error) {
    console.error("Error initializing workspace:", error);
    return {
      success: false,
      error: "Failed to initialize workspace",
    };
  }
};

export async function getWorkspaces() {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  try {
    return await db.workspace.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { members: { some: { userId: user.id } } },
        ],
      },
      orderBy: { createdAt: "asc" },
    });
  } catch (error) {
    console.error("Error fetching workspaces:", error);
    throw new Error(
      `Failed to fetch workspaces: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}

export async function createWorkspace(name: string) {
  const user = await currentUser();

  if (!user) {
    throw new Error("Unauthorized - Please sign in first");
  }

  try {
    return await db.workspace.create({
      data: {
        name: name.trim(),
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: MEMBER_ROLE.ADMIN,
          },
        },
      },
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      throw new Error("You already have a workspace with this name");
    }
    console.error("Error creating workspace:", error);
    throw new Error(
      `Failed to create workspace: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}

export const getWorkspaceById = async (id: string) => {
  try {
    return await db.workspace.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: true,
          },
        },
      },
    });
  } catch (error) {
    console.error("Error fetching workspace:", error);
    throw new Error(
      `Failed to fetch workspace: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};
