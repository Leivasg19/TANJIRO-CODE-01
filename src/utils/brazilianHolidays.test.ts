import test from 'node:test';
import assert from 'node:assert/strict';
import { getBrazilianHolidays, getHolidayByDate } from './brazilianHolidays.ts';

test('getBrazilianHolidays returns fixed national holidays', () => {
  const holidays2026 = getBrazilianHolidays(2026);
  assert.ok(holidays2026.length >= 10);

  const anoNovo = holidays2026.find(h => h.date === '2026-01-01');
  assert.ok(anoNovo);
  assert.equal(anoNovo.name, 'Confraternização Universal (Ano Novo)');

  const tiradentes = holidays2026.find(h => h.date === '2026-04-21');
  assert.ok(tiradentes);
  assert.equal(tiradentes.name, 'Tiradentes');

  const natal = holidays2026.find(h => h.date === '2026-12-25');
  assert.ok(natal);
  assert.equal(natal.name, 'Natal');
});

test('getHolidayByDate finds holiday accurately', () => {
  const tiradentes = getHolidayByDate('2026-04-21');
  assert.ok(tiradentes);
  assert.equal(tiradentes.type, 'nacional');

  const regularDay = getHolidayByDate('2026-04-22');
  assert.equal(regularDay, undefined);
});
