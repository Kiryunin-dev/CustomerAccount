import { describe, expect, it } from 'vitest';
import { positions, rubles } from './formatters';

describe('Сводка по заявке', () => {
  it('показывает копейки только у дробных сумм', () => {
    expect(rubles(0)).toMatch(/^0\s₽$/);
    expect(rubles(123_405)).toMatch(/^1\s234,05\s₽$/);
  });

  it.each([
    [1, 'позицию'],
    [2, 'позиции'],
    [5, 'позиций'],
    [11, 'позиций'],
    [21, 'позицию'],
  ] as const)('подставляет в заголовок «Сумма за %i %s»', (count, label) => {
    expect(positions(count)).toBe(label);
  });
});
