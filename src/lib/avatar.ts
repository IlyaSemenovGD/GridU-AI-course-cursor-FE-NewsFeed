/** Deterministic avatar URL from a seed (matches prior Dicebear usage). */
export function avatarFromSeed(seed: string): string {
  return `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}`
}
