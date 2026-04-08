type TemplateType = 'ac-infinity-cloudplate' | 'ubiquiti-udm' | 'ubiquiti' | 'rackmount-pc' | 'silverstone-rm44' | 'silverstone-rm21' | 'intertech-3u' | 'server-2u' | 'ups' | 'patch-panel' | 'fan-unit' | 'shelf' | 'network-switch' | 'fallback';

const patterns: [RegExp, TemplateType][] = [
  [/ac\s*infinity|cloudplate/i, 'ac-infinity-cloudplate'],
  [/udm\s*pro|udm-pro/i, 'ubiquiti-udm'],
  [/ubiquiti|unifi|udm|usg/i, 'ubiquiti'],
  [/poe.*switch|switch.*poe/i, 'ubiquiti'],
  [/silverstone.*rm44/i, 'silverstone-rm44'],
  [/silverstone.*rm21/i, 'silverstone-rm21'],
  [/inter.?tech|ipc.*3u|3u.*3098/i, 'intertech-3u'],
  [/4u.*rackmount|rackmount.*4u/i, 'rackmount-pc'],
  [/2u.*server|server.*2u/i, 'server-2u'],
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
