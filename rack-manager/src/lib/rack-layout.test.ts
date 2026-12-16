import { describe, it, expect } from 'vitest';
import {
  type Layout, moveTo, validMoves, nearestMove, stepMove, normalizeLayout, compactLayout,
  fitsAt, firstFit, lastUsedU, isValidLayout, pointerToU, labelU, nearestFit } from './rack-layout';

/** Every valid layout of a rack of `totalU` with devices of 1U to 3U. */
function allLayouts(totalU: number): Layout[] {
  const out: Layout[] = [];
  const walk = (u: number, acc: Layout) => {
    if (u > totalU) return void out.push(acc);
    walk(u + 1, acc); // leave this U empty
    for (let size = 1; size <= 3 && u + size - 1 <= totalU; size++) {
      walk(u + size, [...acc, { id: `d${acc.length}`, startU: u, uSize: size }]);
    }
  };
  walk(1, []);
  return out;
}

const positions = (l: Layout) => Object.fromEntries(l.map((d) => [d.id, d.startU]));

/**
 * Independent search. Among all placements where the others keep their order, devices on the far
 * side of the origin keep their position, and devices on the target side move only toward the
 * origin, returns the one with the least total movement (null if none exists).
 */
function bruteForce(layout: Layout, totalU: number, id: string, targetU: number): Layout | null {
  const dragged = layout.find((d) => d.id === id)!;
  const down = targetU > dragged.startU;
  const others = layout.filter((d) => d.id !== id).sort((a, b) => a.startU - b.startU);
  let best: Layout | null = null;
  let bestCost = Infinity;
  const walk = (i: number, acc: Layout, cost: number) => {
    if (i === others.length) {
      const candidate = [...acc, { ...dragged, startU: targetU }];
      const order = [...acc].sort((a, b) => a.startU - b.startU).map((d) => d.id).join();
      if (isValidLayout(candidate, totalU) && order === others.map((d) => d.id).join() && cost < bestCost) {
        best = candidate;
        bestCost = cost;
      }
      return;
    }
    const d = others[i];
    const onTargetSide = targetU === dragged.startU ? false : down ? d.startU > dragged.startU : d.startU < dragged.startU;
    const candidates = !onTargetSide
      ? [d.startU]
      : Array.from({ length: totalU }, (_, k) => k + 1).filter((u) => (down ? u <= d.startU : u >= d.startU));
    for (const u of candidates) walk(i + 1, [...acc, { ...d, startU: u }], cost + Math.abs(u - d.startU));
  };
  walk(0, [], 0);
  return best;
}

describe('moveTo, every state of racks up to 6U', () => {
  for (let totalU = 1; totalU <= 6; totalU++) {
    it(`${totalU}U rack`, () => {
      let checked = 0;
      for (const layout of allLayouts(totalU)) {
        for (const dragged of layout) {
          for (let targetU = 0; targetU <= totalU + 1; targetU++) {
            const result = moveTo(layout, totalU, dragged.id, targetU);
            const expected = bruteForce(layout, totalU, dragged.id, targetU);
            const where = `${JSON.stringify(layout)} drag ${dragged.id} to U${targetU}`;
            checked++;

            if (targetU < 1 || targetU + dragged.uSize - 1 > totalU) {
              expect(result, where).toBeNull();
              continue;
            }
            expect(result && positions(result), where).toEqual(expected && positions(expected));
            if (!result) continue;

            expect(isValidLayout(result, totalU), where).toBe(true); // in rack, whole U, no overlap
            expect(positions(result)[dragged.id], where).toBe(targetU);
            const order = (l: Layout) => l.filter((d) => d.id !== dragged.id).sort((a, b) => a.startU - b.startU).map((d) => d.id);
            expect(order(result), where).toEqual(order(layout));
            expect(result.map((d) => d.uSize), where).toEqual(layout.map((d) => d.uSize));
          }
          // The current position is always a valid target, so a drag can always be cancelled in place.
          expect(positions(moveTo(layout, totalU, dragged.id, dragged.startU)!)).toEqual(positions(layout));
        }
      }
      expect(checked).toBeGreaterThan(0);
    });
  }
});

describe('moveTo, named cases', () => {
  const at = (l: Layout | null) => l && positions(l);

  it('moves nothing else when dragging into empty space', () => {
    const l = [{ id: 'a', startU: 1, uSize: 1 }, { id: 'b', startU: 5, uSize: 2 }];
    expect(at(moveTo(l, 10, 'a', 3))).toEqual({ a: 3, b: 5 });
    expect(at(moveTo(l, 10, 'a', 8))).toEqual({ a: 8, b: 5 });
  });

  it('swaps adjacent devices of different sizes, both directions', () => {
    const l = [{ id: 'a', startU: 1, uSize: 1 }, { id: 'b', startU: 2, uSize: 2 }];
    expect(at(moveTo(l, 3, 'a', 3))).toEqual({ a: 3, b: 1 });
    expect(at(moveTo(l, 3, 'b', 1))).toEqual({ a: 3, b: 1 });
  });

  it('1U across 4U: only U1 and U5 are valid, with or without free space', () => {
    const l = [{ id: 'a', startU: 1, uSize: 1 }, { id: 'b', startU: 2, uSize: 4 }];
    expect([...validMoves(l, 5, 'a').keys()]).toEqual([1, 5]);
    expect([...validMoves(l, 10, 'a').keys()]).toEqual([1, 5, 6, 7, 8, 9, 10]);
    expect(at(moveTo(l, 10, 'a', 5))).toEqual({ a: 5, b: 1 });
  });

  it('never pushes a device into free space on the far side', () => {
    const l = [{ id: 'a', startU: 1, uSize: 1 }, { id: 'b', startU: 2, uSize: 2 }];
    expect(moveTo(l, 10, 'a', 2)).toBeNull();
  });

  it('BUGS.md "not compacting into vacated gaps": 3U moved down 1U, the 1U fills U1', () => {
    const l = [{ id: 'big', startU: 1, uSize: 3 }, { id: 'small', startU: 4, uSize: 1 }];
    expect(at(moveTo(l, 10, 'big', 2))).toEqual({ big: 2, small: 1 });
  });

  it('BUGS.md "compact too aggressively": a passed device moves only as far as it must', () => {
    const l = [{ id: 'big', startU: 1, uSize: 4 }, { id: 'small', startU: 5, uSize: 1 }];
    expect(at(moveTo(l, 12, 'big', 3))).toEqual({ big: 3, small: 2 });
    expect(at(moveTo(l, 12, 'big', 6))).toEqual({ big: 6, small: 5 });
  });

  it('a passed device may use free space that was already beside the origin', () => {
    const l = [{ id: 'a', startU: 4, uSize: 1 }, { id: 'b', startU: 5, uSize: 4 }];
    expect(at(moveTo(l, 8, 'a', 5))).toEqual({ a: 5, b: 1 });
  });

  it('devices on the far side of the origin never move', () => {
    const l = [{ id: 'x', startU: 2, uSize: 1 }, { id: 'a', startU: 3, uSize: 1 }, { id: 'b', startU: 4, uSize: 2 }];
    expect(moveTo(l, 5, 'a', 4)).toBeNull(); // would need x to move up
    expect(at(moveTo(l, 5, 'a', 5))).toEqual({ x: 2, a: 5, b: 3 });
  });

  it('unknown device', () => {
    expect(moveTo([], 4, 'nope', 1)).toBeNull();
  });
});

describe('nearestMove and stepMove', () => {
  const l = [{ id: 'a', startU: 1, uSize: 1 }, { id: 'b', startU: 2, uSize: 4 }];
  const startOf = (layout: Layout, id: string) => layout.find((d) => d.id === id)!.startU;

  it('switches at the midpoint of the neighbour', () => {
    expect(startOf(nearestMove(l, 5, 'a', 2), 'a')).toBe(1);
    expect(startOf(nearestMove(l, 5, 'a', 3), 'a')).toBe(1); // tie goes to the current position
    expect(startOf(nearestMove(l, 5, 'a', 4), 'a')).toBe(5);
  });

  it('clamps beyond the rack', () => {
    expect(startOf(nearestMove(l, 5, 'a', -20), 'a')).toBe(1);
    expect(startOf(nearestMove(l, 5, 'a', 99), 'a')).toBe(5);
    expect(startOf(nearestMove(l, 5, 'b', 99), 'b')).toBe(2);
  });

  it('always returns a valid layout, for every state up to 5U', () => {
    for (let totalU = 1; totalU <= 5; totalU++) {
      for (const layout of allLayouts(totalU)) {
        for (const d of layout) {
          for (let desired = -2; desired <= totalU + 3; desired++) {
            expect(isValidLayout(nearestMove(layout, totalU, d.id, desired), totalU)).toBe(true);
          }
        }
      }
    }
  });

  it('returns an invalid committed layout unchanged', () => {
    const bad = [{ id: 'a', startU: 1, uSize: 2 }, { id: 'b', startU: 2, uSize: 2 }];
    expect(nearestMove(bad, 3, 'a', 2)).toBe(bad);
  });

  it('stepMove goes to the next valid target and stops at the rack edge', () => {
    expect(startOf(stepMove(l, 5, 'a', 1), 'a')).toBe(5);
    expect(stepMove(l, 5, 'a', -1)).toBe(l);
    expect(startOf(stepMove(l, 5, 'b', -1), 'b')).toBe(1);
  });
});

describe('normalizeLayout, compactLayout and fit checks', () => {
  it('leaves every valid layout unchanged', () => {
    for (const layout of allLayouts(5)) {
      expect(normalizeLayout(layout, 5)).toEqual({ layout, totalU: 5 });
    }
  });

  it('repairs every shifted, overlapping or out-of-rack layout', () => {
    for (const layout of allLayouts(5)) {
      for (const shift of [-3, -1, 2]) {
        for (const d of layout) {
          const broken = layout.map((o) => (o.id === d.id ? { ...o, startU: o.startU + shift } : o));
          const fixed = normalizeLayout(broken, 5);
          expect(isValidLayout(fixed.layout, fixed.totalU)).toBe(true);
          expect(fixed.totalU).toBeGreaterThanOrEqual(5);
        }
      }
    }
  });

  it('grows the rack only when the last device needs it', () => {
    const broken = [{ id: 'a', startU: 2, uSize: 2 }, { id: 'b', startU: 2, uSize: 2 }];
    expect(normalizeLayout(broken, 4).totalU).toBe(5);
    expect(normalizeLayout([{ id: 'a', startU: NaN, uSize: 1 }], 2)).toEqual({ layout: [{ id: 'a', startU: 1, uSize: 1 }], totalU: 2 });
  });

  it('compacts toward U1 in order', () => {
    const l = [{ id: 'b', startU: 6, uSize: 2 }, { id: 'a', startU: 3, uSize: 1 }];
    expect(positions(compactLayout(l))).toEqual({ a: 1, b: 2 });
  });

  it('fit checks', () => {
    const l = [{ id: 'a', startU: 2, uSize: 2 }];
    expect(fitsAt(l, 5, 1, 1)).toBe(true);
    expect(fitsAt(l, 5, 1, 2)).toBe(false);
    expect(fitsAt(l, 5, 4, 3)).toBe(false);
    expect(fitsAt(l, 5, 2, 3, 'a')).toBe(true); // resizing a itself
    expect(firstFit(l, 5, 2)).toBe(4);
    expect(firstFit(l, 5, 3)).toBeNull();
    expect(lastUsedU(l)).toBe(3);
    expect(lastUsedU([])).toBe(0);
  });
});

describe('pointerToU', () => {
  it('maps the top edge of the dragged device to a start U', () => {
    // 10U rack, 400px tall at top=100: 40px per U.
    expect(pointerToU(100, 0, 100, 400, 10)).toBe(1);
    expect(pointerToU(119, 0, 100, 400, 10)).toBe(1);
    expect(pointerToU(121, 0, 100, 400, 10)).toBe(2);
    expect(pointerToU(250, 30, 100, 400, 10)).toBe(4); // grabbed 30px below the device's top
    expect(pointerToU(0, 0, 100, 400, 10)).toBeLessThan(1); // nearestMove clamps
  });
});

it('labelU numbers the rack from the bottom and names a device by its lowest U', () => {
  expect(labelU(18, 18)).toBe(1);
  expect(labelU(18, 1)).toBe(18);
  expect(labelU(18, 17, 2)).toBe(1);
  expect(labelU(18, 5, 4)).toBe(11);
});

it('nearestFit finds the free position nearest to the pointer and moves nothing', () => {
  const layout = [{ id: 'a', startU: 3, uSize: 2 }]; // rows 3-4 of 6
  expect(nearestFit(layout, 6, 1, 3)).toBe(2);
  expect(nearestFit(layout, 6, 2, 4)).toBe(5);
  expect(nearestFit(layout, 6, 2, -9)).toBe(1);
  expect(nearestFit(layout, 6, 3, 1)).toBeNull();
});
