export function levelCuts(values: number[]): number[] {
  const sorted = values.filter((v) => v > 0).sort((a, b) => a - b);
  return [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(q * (sorted.length - 1))] ?? 0);
}

export function level(value: number, cuts: number[]): number {
  return value > 0 ? 1 + cuts.filter((cut) => value > cut).length : 0;
}
