// Tier ranking for CPUs. Higher number = more powerful.
// Covers Intel 4th-12th gen and Ryzen 3000-5000 series.
const CPU_TIERS: Record<string, number> = {
  // Intel older
  'i3-4340': 5,
  'i5-2500K': 8,
  'i5-6600': 12,
  'i7-6700': 18,
  'i5-8400': 22,
  'i7-8700': 28,
  'i5-9400F': 23,
  'i5-9600K': 25,
  'i7-9700K': 30,
  'i9-9900K': 35,

  // Intel 10th gen
  'i3-10100': 15,
  'i5-10400': 24,
  'i5-10500': 25,
  'i5-10600K': 27,
  'i7-10700': 32,
  'i7-10700K': 34,
  'i9-10900K': 38,

  // Intel 11th gen
  'i5-11400': 26,
  'i5-11600K': 29,
  'i7-11700': 33,
  'i7-11700K': 36,
  'i9-11900K': 39,

  // Intel 12th gen
  'i5-12400': 30,
  'i5-12600K': 35,
  'i7-12700': 40,
  'i7-12700K': 42,
  'i9-12900K': 48,

  // Intel 13th gen
  'i5-13400': 33,
  'i5-13600K': 40,
  'i7-13700K': 47,
  'i9-13900K': 52,

  // Intel 14th gen
  'i5-14400': 34,
  'i5-14600K': 41,
  'i7-14700K': 48,
  'i9-14900K': 53,

  // AMD Ryzen 3000
  'Ryzen 5 3600': 25,
  'Ryzen 5 3600X': 26,
  'Ryzen 7 3700X': 30,
  'Ryzen 7 3800X': 32,
  'Ryzen 9 3900X': 37,
  'Ryzen 9 3950X': 40,

  // AMD Ryzen 5000
  'Ryzen 5 5600': 30,
  'Ryzen 5 5600X': 32,
  'Ryzen 7 5700X': 36,
  'Ryzen 7 5800X': 38,
  'Ryzen 7 5800X3D': 42,
  'Ryzen 9 5900X': 44,
  'Ryzen 9 5950X': 47,

  // AMD Ryzen 7000
  'Ryzen 5 7600': 36,
  'Ryzen 5 7600X': 38,
  'Ryzen 7 7700X': 43,
  'Ryzen 7 7800X3D': 48,
  'Ryzen 9 7900X': 50,
  'Ryzen 9 7950X': 55,
};

// Extract CPU model from a full name like "Intel i7-12700" or "AMD Ryzen 5 5600X"
export function normalizeCpuName(name: string): string | null {
  if (!name) return null;

  // Try matching known patterns from most specific to least
  for (const key of Object.keys(CPU_TIERS).sort((a, b) => b.length - a.length)) {
    if (name.toLowerCase().includes(key.toLowerCase())) {
      return key;
    }
  }
  return null;
}

export function getCpuTier(name: string): number | null {
  const normalized = normalizeCpuName(name);
  if (!normalized) return null;
  return CPU_TIERS[normalized] ?? null;
}

export default CPU_TIERS;
