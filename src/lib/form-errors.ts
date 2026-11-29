import { toast } from "@/lib/toast";

/** Collect validation messages without following field refs or repeating the same message. */
export function formErrorMessages(errors: unknown): string[] {
  const messages = new Set<string>();
  const visited = new WeakSet<object>();
  function visit(value: unknown) {
    if (!value || typeof value !== "object" || visited.has(value)) return;
    visited.add(value);
    if ("message" in value && typeof value.message === "string" && value.message.trim()) messages.add(value.message.trim());
    for (const [key, child] of Object.entries(value)) {
      if (!["ref", "message", "type", "types"].includes(key)) visit(child);
    }
  }
  visit(errors);
  return [...messages];
}

export function notifyFormError(messages: string[], id?: string) {
  const unique = [...new Set(messages.filter(Boolean))];
  if (!unique.length) return;
  const description = unique.slice(0, 4).join("\n") + (unique.length > 4 ? `\n${unique.length - 4} more ${unique.length === 5 ? "field needs" : "fields need"} attention.` : "");
  toast.error("Please check the form", { id, description, duration: 3000, closeButton: true });
}
