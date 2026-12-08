type ClassValue = string | number | false | null | undefined | ClassValue[] | Record<string, unknown>;

function flatten(value: ClassValue): string[] {
  if (!value) return [];
  if (typeof value === "string" || typeof value === "number") return [String(value)];
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (typeof value === "object") return Object.entries(value).filter(([, enabled]) => enabled).map(([name]) => name);
  return [];
}

export function cn(...inputs: ClassValue[]) {
  return inputs.flatMap(flatten).join(" ");
}
