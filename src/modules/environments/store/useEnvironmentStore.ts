import { create } from "zustand";

export interface ActiveEnvironment {
  id: string;
  name: string;
  values: Record<string, string>;
}

interface EnvironmentStore {
  activeEnvironmentId: string | null;
  activeVariables: Record<string, string>;
  setActiveEnvironment: (env: ActiveEnvironment | null) => void;
}

export const useEnvironmentStore = create<EnvironmentStore>((set) => ({
  activeEnvironmentId: null,
  activeVariables: {},
  setActiveEnvironment: (env) =>
    set({
      activeEnvironmentId: env ? env.id : null,
      activeVariables: env ? env.values || {} : {},
    }),
}));

/**
 * Replaces `{{VAR_NAME}}` placeholders with active environment variable values.
 */
export function interpolateVariables(
  input: string,
  variables: Record<string, string>,
): string {
  if (!input || !variables || Object.keys(variables).length === 0) {
    return input;
  }

  return input.replace(/\{\{\s*([^}\s]+)\s*\}\}/g, (match, key: string) => {
    return Object.prototype.hasOwnProperty.call(variables, key)
      ? String(variables[key])
      : match;
  });
}

export function interpolateRecord(
  record: Record<string, string> | undefined,
  variables: Record<string, string>,
): Record<string, string> | undefined {
  if (!record) return undefined;
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(record)) {
    const resolvedKey = interpolateVariables(k, variables);
    const resolvedVal = interpolateVariables(v, variables);
    if (resolvedKey.trim()) {
      result[resolvedKey] = resolvedVal;
    }
  }
  return result;
}
