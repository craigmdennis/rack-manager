// Tier ranking for GPUs. Higher number = more powerful.
// Covers GTX 1060 through RTX 4080 range.
const GPU_TIERS: Record<string, number> = {
  // GTX 10 series
  'GTX 960': 10,
  'GTX 1050': 15,
  'GTX 1050 Ti': 17,
  'GTX 1060': 20,
  'GTX 1070': 30,
  'GTX 1070 Ti': 33,
  'GTX 1080': 35,
  'GTX 1080 Ti': 40,

  // GTX 16 series
  'GTX 1650': 22,
  'GTX 1650 Super': 25,
  'GTX 1660': 27,
  'GTX 1660 Super': 29,
  'GTX 1660 Ti': 31,

  // RTX 20 series
  'RTX 2060': 38,
  'RTX 2060 Super': 42,
  'RTX 2070': 45,
  'RTX 2070 Super': 48,
  'RTX 2080': 50,
  'RTX 2080 Super': 53,
  'RTX 2080 Ti': 55,

  // RTX 30 series
  'RTX 3060': 44,
  'RTX 3060 Ti': 49,
  'RTX 3070': 52,
  'RTX 3070 Ti': 54,
  'RTX 3080': 60,
  'RTX 3080 Ti': 63,
  'RTX 3090': 65,
  'RTX 3090 Ti': 67,

  // RTX 40 series
  'RTX 4060': 51,
  'RTX 4060 Ti': 56,
  'RTX 4070': 58,
  'RTX 4070 Super': 62,
  'RTX 4070 Ti': 64,
  'RTX 4070 Ti Super': 66,
  'RTX 4080': 70,
  'RTX 4080 Super': 72,
  'RTX 4090': 80,

  // AMD RX 6000
  'RX 6600': 40,
  'RX 6600 XT': 44,
  'RX 6700 XT': 49,
  'RX 6800': 55,
  'RX 6800 XT': 60,
  'RX 6900 XT': 64,

  // AMD RX 7000
  'RX 7600': 45,
  'RX 7700 XT': 53,
  'RX 7800 XT': 58,
  'RX 7900 XT': 68,
  'RX 7900 XTX': 72,
};

// Extract GPU model from a full product name like "ASUS TUF RTX 3070"
export function normalizeGpuName(name: string): string | null {
  if (!name) return null;
  const upper = name.toUpperCase();

  // Try matching known patterns from most specific to least
  for (const key of Object.keys(GPU_TIERS).sort((a, b) => b.length - a.length)) {
    if (upper.includes(key.toUpperCase())) {
      return key;
    }
  }
  return null;
}

export function getGpuTier(name: string): number | null {
  const normalized = normalizeGpuName(name);
  if (!normalized) return null;
  return GPU_TIERS[normalized] ?? null;
}

export default GPU_TIERS;
