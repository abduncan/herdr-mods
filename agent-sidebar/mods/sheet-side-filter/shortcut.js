// Picks the key binding that fits the current platform from a list of shortcuts.
export function pickBinding(bindings, mac) {
  if (!Array.isArray(bindings) || bindings.length === 0) return undefined;
  const tokens = binding => String(binding?.keys ?? "").toLowerCase().split(/[-\s]+/);
  const platform = binding => tokens(binding).some(k => ["cmd", "super", "win", "platform"].includes(k));
  if (mac) return bindings.find(b => platform(b) || tokens(b).includes("secondary")) ?? bindings[0];
  return bindings.find(b => !platform(b)) ?? bindings[0];
}
