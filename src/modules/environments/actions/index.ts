"use server";

import db from "@/lib/db";
import { currentUser } from "@/modules/authentication/actions";

export interface EnvironmentVariable {
  key: string;
  value: string;
  enabled?: boolean;
}

export async function getEnvironments(workspaceId: string) {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  return db.environment.findMany({
    where: { workspaceId },
    orderBy: { name: "asc" },
  });
}

export async function createEnvironment(
  workspaceId: string,
  name: string,
  values: Record<string, string> = {},
) {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  return db.environment.create({
    data: {
      workspaceId,
      name: name.trim(),
      values,
    },
  });
}

export async function updateEnvironment(
  environmentId: string,
  data: { name?: string; values?: Record<string, string> },
) {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  return db.environment.update({
    where: { id: environmentId },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.values !== undefined ? { values: data.values } : {}),
    },
  });
}

export async function deleteEnvironment(environmentId: string) {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  return db.environment.delete({
    where: { id: environmentId },
  });
}
