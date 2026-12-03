export type AssertionTarget =
  | "status"
  | "duration"
  | "header"
  | "jsonpath"
  | "body";

export type AssertionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "exists"
  | "less_than"
  | "greater_than"
  | "is_array"
  | "not_empty";

export interface RequestAssertion {
  id: string;
  enabled: boolean;
  target: AssertionTarget;
  property?: string; // header name or dot/bracket JSON path (e.g. data.user.id or items[0].name)
  operator: AssertionOperator;
  expected?: string;
}

export interface AssertionEvalResult {
  id: string;
  name: string;
  passed: boolean;
  actual: string;
  expected: string;
  isCustom?: boolean;
}

/**
 * Resolves simple dot & bracket JSON paths like "data.users[0].email" or "items.length".
 */
export function resolveJsonPath(obj: unknown, path: string): { found: boolean; value: unknown } {
  if (!path.trim()) return { found: false, value: undefined };

  const normalized = path
    .trim()
    .replace(/^\$\.?/, "")
    .replace(/\[(\d+)\]/g, ".$1");

  const segments = normalized.split(".").filter(Boolean);
  let current: unknown = obj;

  for (const segment of segments) {
    if (current === null || current === undefined) {
      return { found: false, value: undefined };
    }
    if (Array.isArray(current)) {
      if (segment === "length") {
        current = current.length;
        continue;
      }
      const idx = Number(segment);
      if (Number.isInteger(idx) && idx >= 0 && idx < current.length) {
        current = current[idx];
        continue;
      }
      return { found: false, value: undefined };
    }
    if (typeof current === "object") {
      if (Object.prototype.hasOwnProperty.call(current, segment)) {
        current = (current as Record<string, unknown>)[segment];
        continue;
      }
      return { found: false, value: undefined };
    }
    return { found: false, value: undefined };
  }

  return { found: true, value: current };
}

function formatAssertionLabel(a: RequestAssertion): string {
  const opLabel: Record<AssertionOperator, string> = {
    equals: "equals",
    not_equals: "does not equal",
    contains: "contains",
    exists: "exists",
    less_than: "is less than",
    greater_than: "is greater than",
    is_array: "is an array",
    not_empty: "is not empty",
  };

  const subject =
    a.target === "status"
      ? "Status code"
      : a.target === "duration"
        ? "Response time (ms)"
        : a.target === "header"
          ? `Header "${a.property || ""}"`
          : a.target === "jsonpath"
            ? `JSON "${a.property || "$"}` + `"`
            : "Response body";

  const needsExpected = ![
    "exists",
    "is_array",
    "not_empty",
  ].includes(a.operator);

  return needsExpected
    ? `${subject} ${opLabel[a.operator]} ${a.expected ?? ""}`
    : `${subject} ${opLabel[a.operator]}`;
}

export function evaluateAssertions(
  assertions: RequestAssertion[],
  ctx: {
    status?: number;
    duration?: number;
    headers: Record<string, string>;
    parsedJson: unknown;
    isValidJson: boolean;
    rawBody: string;
    errorMessage?: string;
  },
): AssertionEvalResult[] {
  const results: AssertionEvalResult[] = [];

  for (const a of assertions) {
    if (!a.enabled) continue;

    const label = formatAssertionLabel(a);
    const expectedStr = a.expected ?? "";

    if (ctx.errorMessage) {
      results.push({
        id: a.id,
        name: label,
        passed: false,
        actual: `Error: ${ctx.errorMessage}`,
        expected: expectedStr || a.operator,
        isCustom: true,
      });
      continue;
    }

    let actualVal: unknown = undefined;
    let found = true;

    if (a.target === "status") {
      actualVal = ctx.status;
      found = typeof ctx.status === "number";
    } else if (a.target === "duration") {
      actualVal = ctx.duration;
      found = typeof ctx.duration === "number";
    } else if (a.target === "header") {
      const prop = (a.property || "").trim().toLowerCase();
      const match = Object.entries(ctx.headers).find(
        ([k]) => k.toLowerCase() === prop,
      );
      found = Boolean(match);
      actualVal = match?.[1];
    } else if (a.target === "jsonpath") {
      if (!ctx.isValidJson) {
        found = false;
        actualVal = undefined;
      } else {
        const res = resolveJsonPath(ctx.parsedJson, a.property || "");
        found = res.found;
        actualVal = res.value;
      }
    } else if (a.target === "body") {
      actualVal = ctx.rawBody;
      found = ctx.rawBody.length > 0;
    }

    const actualDisplay = !found
      ? "undefined"
      : typeof actualVal === "object"
        ? JSON.stringify(actualVal)
        : String(actualVal);

    let passed = false;
    switch (a.operator) {
      case "exists":
        passed = found && actualVal !== undefined && actualVal !== null;
        break;
      case "not_empty":
        passed =
          found &&
          actualVal !== null &&
          actualVal !== undefined &&
          (Array.isArray(actualVal)
            ? actualVal.length > 0
            : typeof actualVal === "object"
              ? Object.keys(actualVal as object).length > 0
              : String(actualVal).trim().length > 0);
        break;
      case "is_array":
        passed = found && Array.isArray(actualVal);
        break;
      case "equals":
        passed = found && String(actualVal).trim() === expectedStr.trim();
        break;
      case "not_equals":
        passed = found && String(actualVal).trim() !== expectedStr.trim();
        break;
      case "contains":
        passed =
          found &&
          actualDisplay.toLowerCase().includes(expectedStr.toLowerCase());
        break;
      case "less_than": {
        const numActual = Number(actualVal);
        const numExpected = Number(expectedStr);
        passed =
          found &&
          !Number.isNaN(numActual) &&
          !Number.isNaN(numExpected) &&
          numActual < numExpected;
        break;
      }
      case "greater_than": {
        const numActual = Number(actualVal);
        const numExpected = Number(expectedStr);
        passed =
          found &&
          !Number.isNaN(numActual) &&
          !Number.isNaN(numExpected) &&
          numActual > numExpected;
        break;
      }
    }

    results.push({
      id: a.id,
      name: label,
      passed,
      actual: actualDisplay.slice(0, 120),
      expected: expectedStr || a.operator.replace(/_/g, " "),
      isCustom: true,
    });
  }

  return results;
}
