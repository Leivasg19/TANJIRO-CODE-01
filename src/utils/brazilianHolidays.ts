/**
 * Utilities for Brazilian National Holidays (Feriados Nacionais Brasileiros)
 * Supports dynamic Easter calculation (Algoritmo de Meeus/Jones/Butcher)
 * Includes official fixed and movable national holidays in Brazil.
 */

export interface BrazilianHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  type: 'nacional' | 'facultativo';
  description?: string;
}

/**
 * Calculates Gregorian Easter date for a given year
 */
function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns all Brazilian holidays for a given year
 */
export function getBrazilianHolidays(year: number): BrazilianHoliday[] {
  const easter = getEasterSunday(year);

  // Movable holidays based on Easter
  const carnavalSegunda = addDays(easter, -48);
  const carnavalTerca = addDays(easter, -47);
  const quartaCinzas = addDays(easter, -46);
  const sextaFeiraSanta = addDays(easter, -2);
  const corpusChristi = addDays(easter, 60);

  const holidays: BrazilianHoliday[] = [
    // Feriados Fixos
    {
      date: `${year}-01-01`,
      name: 'Confraternização Universal (Ano Novo)',
      type: 'nacional',
      description: 'Celebração da virada de ano e fraternidade universal.',
    },
    {
      date: formatDateISO(carnavalSegunda),
      name: 'Carnaval (Segunda-feira)',
      type: 'facultativo',
      description: 'Ponto facultativo de Carnaval.',
    },
    {
      date: formatDateISO(carnavalTerca),
      name: 'Carnaval (Terça-feira)',
      type: 'facultativo',
      description: 'Festa popular de Carnaval.',
    },
    {
      date: formatDateISO(quartaCinzas),
      name: 'Quarta-feira de Cinzas',
      type: 'facultativo',
      description: 'Início da Quaresma (ponto facultativo até 14h).',
    },
    {
      date: formatDateISO(sextaFeiraSanta),
      name: 'Sexta-feira Santa (Paixão de Cristo)',
      type: 'nacional',
      description: 'Feriado nacional religioso em memória do sacrifício de Jesus.',
    },
    {
      date: formatDateISO(easter),
      name: 'Domingo de Páscoa',
      type: 'facultativo',
      description: 'Celebração cristã da Ressurreição de Jesus.',
    },
    {
      date: `${year}-04-21`,
      name: 'Tiradentes',
      type: 'nacional',
      description: 'Homenagem a Joaquim José da Silva Xavier, mártir da Inconfidência Mineira.',
    },
    {
      date: `${year}-05-01`,
      name: 'Dia do Trabalhador',
      type: 'nacional',
      description: 'Dia mundial de valorização da força de trabalho.',
    },
    {
      date: formatDateISO(corpusChristi),
      name: 'Corpus Christi',
      type: 'facultativo',
      description: 'Celebração católica da Eucaristia.',
    },
    {
      date: `${year}-09-07`,
      name: 'Independência do Brasil',
      type: 'nacional',
      description: 'Grito do Ipiranga (1822) e independência brasileira.',
    },
    {
      date: `${year}-10-12`,
      name: 'Nossa Senhora Aparecida',
      type: 'nacional',
      description: 'Padroeira do Brasil e Dia das Crianças.',
    },
    {
      date: `${year}-10-28`,
      name: 'Dia do Servidor Público',
      type: 'facultativo',
      description: 'Ponto facultativo em órgãos públicos.',
    },
    {
      date: `${year}-11-02`,
      name: 'Finados',
      type: 'nacional',
      description: 'Dia de recordação e oração pelos entes falecidos.',
    },
    {
      date: `${year}-11-15`,
      name: 'Proclamação da República',
      type: 'nacional',
      description: 'Marca o fim do Império e início da República (1889).',
    },
    {
      date: `${year}-11-20`,
      name: 'Dia Nacional de Zumbi e da Consciência Negra',
      type: 'nacional',
      description: 'Feriado nacional em reflexão sobre a cultura afro-brasileira e luta contra o racismo (Lei nº 14.759).',
    },
    {
      date: `${year}-12-24`,
      name: 'Véspera de Natal',
      type: 'facultativo',
      description: 'Ponto facultativo após 14h.',
    },
    {
      date: `${year}-12-25`,
      name: 'Natal',
      type: 'nacional',
      description: 'Celebração do nascimento de Jesus Cristo.',
    },
    {
      date: `${year}-12-31`,
      name: 'Véspera de Ano Novo',
      type: 'facultativo',
      description: 'Ponto facultativo após 14h.',
    },
  ];

  return holidays.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Checks if a specific date string (YYYY-MM-DD) is a Brazilian Holiday
 */
export function getHolidayByDate(dateStr: string): BrazilianHoliday | undefined {
  if (!dateStr) return undefined;
  const [yearStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  if (isNaN(year)) return undefined;

  const holidays = getBrazilianHolidays(year);
  return holidays.find((h) => h.date === dateStr);
}
