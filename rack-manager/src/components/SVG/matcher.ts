type TemplateType = 'ubiquiti' | 'rackmount-pc' | 'server-2u' | 'ups' | 'patch-panel' | 'fan-unit' | 'shelf' | 'network-switch' | 'fallback';

const patterns: [RegExp, TemplateType][] = [
  [/ubiquiti|unifi|udm|usg/i, 'ubiquiti'],
  [/poe.*switch|switch.*poe/i, 'ubiquiti'],
  [/silverstone.*rm44|4u.*rackmount|rackmount.*4u/i, 'rackmount-pc'],
  [/silverstone.*rm21|2u.*server|server.*2u/i, 'server-2u'],
  [/apc|ups|battery|smart-ups/i, 'ups'],
  [/patch.*panel/i, 'patch-panel'],
  [/fan|cooling/i, 'fan-unit'],
  [/shelf|blanking|blank/i, 'shelf'],
  [/switch|router/i, 'network-switch'],
];

export function matchTemplate(productName: string): TemplateType {
  for (const [pattern, template] of patterns) {
    if (pattern.test(productName)) {
      return template;
    }
  }
  return 'fallback';
}
