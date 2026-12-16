// Suggests a built-in template from a product name. Used for the default in the device form and
// for data saved before devices stored a templateId. Rendering reads device.templateId.
const patterns: [RegExp, string][] = [
  [/ac\s*infinity|cloudplate/i, 'ac-infinity-cloudplate'],
  [/udm\s*pro|udm-pro/i, 'ubiquiti-udm'],
  [/ubiquiti|unifi|udm|usg/i, 'ubiquiti'],
  [/poe.*switch|switch.*poe/i, 'ubiquiti'],
  [/silverstone.*rm44/i, 'silverstone-rm44'],
  [/silverstone.*rm21/i, 'silverstone-rm21'],
  [/inter.?tech|ipc.*3u|3u.*3098/i, 'intertech-3u'],
  [/4u.*rackmount|rackmount.*4u/i, 'rackmount-pc'],
  [/2u.*server|server.*2u/i, 'rackmount-pc'],
  [/jet\s*kvm/i, 'jetkvm-mount'],
  [/apc|ups|battery|smart-ups/i, 'ups'],
  [/patch.*panel/i, 'patch-panel'],
  [/fan|cooling/i, 'fan-unit'],
  [/shelf|blanking|blank/i, 'shelf'],
  [/switch|router/i, 'network-switch'],
];

export function matchTemplate(productName: string): string | null {
  for (const [pattern, template] of patterns) {
    if (pattern.test(productName)) {
      return template;
    }
  }
  return null;
}
