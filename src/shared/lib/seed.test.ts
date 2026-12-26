import { describe, expect, it } from 'vitest';
import { createInitialData } from './seed.ts';

/**
 * Le jeu d'exemples est PUBLIC (dépôt, bundle, captures) : il doit être
 * inventé. Une comptabilité réelle se trahit par ses centimes, d'où la règle
 * des montants ronds ; elle interdit de recopier un relevé ligne à ligne.
 */
describe('jeu d’exemples', () => {
  const data = createInitialData();
  const active = data.seasons.find(s => s.id === data.activeSeasonId)!;
  const closed = data.seasons.filter(s => s.status === 'cloturee');

  it('n’emploie que des montants ronds, donc inventés', () => {
    const amounts = [
      ...data.entries.flatMap(e => [
        e.amount,
        ...Object.values(e.components ?? {}),
      ]),
      ...data.recurrings.map(r => r.amount),
      ...data.adherents.map(a => a.amount ?? 0),
      ...data.seasons.flatMap(s => [
        s.openingBalance,
        s.closingBalance ?? 0,
        s.summary?.totalRecettes ?? 0,
        s.summary?.totalDepenses ?? 0,
      ]),
    ];
    expect(amounts.filter(a => a % 5 !== 0)).toEqual([]);
  });

  it('enchaîne les saisons : chaque reliquat ouvre la suivante', () => {
    const chain = [...closed, active];
    for (let i = 1; i < chain.length; i++) {
      expect(chain[i]!.openingBalance).toBe(chain[i - 1]!.closingBalance);
    }
    for (const s of closed) {
      expect(s.summary!.totalRecettes - s.summary!.totalDepenses).toBe(
        s.closingBalance
      );
    }
  });

  it('date chaque écriture dans la saison ouverte', () => {
    const outside = data.entries.filter(
      e => e.date < active.startDate || e.date > active.endDate
    );
    expect(outside.map(e => e.label)).toEqual([]);
  });

  it('équilibre les composantes et l’écriture compensée', () => {
    for (const e of data.entries.filter(x => x.components)) {
      const sum = Object.values(e.components!).reduce((t, c) => t + c, 0);
      expect(sum).toBe(e.amount);
    }
    const amountOf = (code: string) =>
      data.entries.find(e => e.categoryCode === code)!.amount;
    expect(amountOf('R-COMP')).toBe(amountOf('D-COMP'));
  });
});
