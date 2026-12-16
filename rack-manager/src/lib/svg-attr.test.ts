import { expect, test } from 'vitest';
import { isSafeSvgAttr } from './svg-attr';

test('keeps what a drawing needs', () => {
  for (const [name, value] of [
    ['fill', '#1d1d20'], ['fill', 'url(#grad)'], ['fill', 'rgb(10, 20, 30)'], ['filter', 'url( #blur )'],
    ['transform', 'translate(5,10) rotate(45)'], ['href', '#port'], ['d', 'M1 2.2h2.5v-1.4z'],
  ]) expect(isSafeSvgAttr(name, value), `${name}=${value}`).toBe(true);
});

test('removes anything that can load from another site', () => {
  for (const [name, value] of [
    ['fill', 'url(https://evil.example/x.svg#a)'], ['fill', "url('//evil.example/x')"], ['fill', 'u\\72l(https://evil.example)'],
    ['filter', 'url(#a) url(http://evil.example)'], ['mask', 'image-set("https://evil.example/a.png" 1x)'],
    ['style', 'fill: red'], ['href', 'https://evil.example'], ['xlink:href', 'data:image/svg+xml,x'], ['x:href', 'https://evil.example'], ['fill', 'var(--x)'],
  ]) expect(isSafeSvgAttr(name, value), `${name}=${value}`).toBe(false);
});
