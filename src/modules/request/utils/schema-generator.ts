/**
 * Instant, deterministic JSON -> TypeScript Interface & Zod Schema generator.
 */

function toPascalCase(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  if (!cleaned) return "Item";
  return /^\d/.test(cleaned) ? `Item${cleaned}` : cleaned;
}

function safePropKey(key: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
}

export function jsonToTypeScript(
  data: unknown,
  rootName = "ApiResponse",
): string {
  const interfaces = new Map<string, string>();

  function inferType(value: unknown, nameHint: string): string {
    if (value === null) return "null";
    if (value === undefined) return "unknown";

    if (Array.isArray(value)) {
      if (value.length === 0) return "unknown[]";
      const elementTypes = new Set<string>();
      for (const item of value.slice(0, 10)) {
        elementTypes.add(inferType(item, `${nameHint}Item`));
      }
      const union = Array.from(elementTypes).join(" | ");
      return elementTypes.size > 1 ? `(${union})[]` : `${union}[]`;
    }

    if (typeof value === "object") {
      const interfaceName = toPascalCase(nameHint);
      const entries = Object.entries(value as Record<string, unknown>);
      const lines = entries.map(([k, v]) => {
        const childType = inferType(v, `${interfaceName}${toPascalCase(k)}`);
        return `  ${safePropKey(k)}: ${childType};`;
      });
      interfaces.set(
        interfaceName,
        `export interface ${interfaceName} {\n${lines.join("\n")}\n}`,
      );
      return interfaceName;
    }

    return typeof value;
  }

  const rootType = inferType(data, rootName);

  if (interfaces.size === 0) {
    return `export type ${toPascalCase(rootName)} = ${rootType};`;
  }

  const ordered = Array.from(interfaces.values()).reverse();
  if (!interfaces.has(toPascalCase(rootName))) {
    ordered.push(`export type ${toPascalCase(rootName)} = ${rootType};`);
  }
  return ordered.join("\n\n");
}

export function jsonToZod(data: unknown, rootName = "apiResponseSchema"): string {
  function inferZod(value: unknown, indent = 0): string {
    const pad = "  ".repeat(indent);
    const nextPad = "  ".repeat(indent + 1);

    if (value === null) return "z.null()";
    if (value === undefined) return "z.unknown()";

    if (Array.isArray(value)) {
      if (value.length === 0) return "z.array(z.unknown())";
      return `z.array(${inferZod(value[0], indent)})`;
    }

    if (typeof value === "object") {
      const entries = Object.entries(value as Record<string, unknown>);
      if (entries.length === 0) return "z.record(z.string(), z.unknown())";
      const lines = entries.map(
        ([k, v]) => `${nextPad}${safePropKey(k)}: ${inferZod(v, indent + 1)},`,
      );
      return `z.object({\n${lines.join("\n")}\n${pad}})`;
    }

    if (typeof value === "string") {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "z.string().email()";
      if (/^https?:\/\//i.test(value)) return "z.string().url()";
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value))
        return "z.string().datetime()";
      return "z.string()";
    }

    if (typeof value === "number") {
      return Number.isInteger(value) ? "z.number().int()" : "z.number()";
    }

    if (typeof value === "boolean") return "z.boolean()";

    return "z.unknown()";
  }

  const body = inferZod(data, 0);
  const typeName = toPascalCase(rootName.replace(/Schema$/i, ""));

  return `import { z } from "zod";\n\nexport const ${rootName} = ${body};\n\nexport type ${typeName} = z.infer<typeof ${rootName}>;`;
}
