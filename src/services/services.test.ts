import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceIntent } from '../hooks/useSpeechToText.ts';
import { CALENDAR_CATEGORY_COLORS } from './calendarService.ts';
import { TANJIRO_DEFAULT_LIST_TITLE } from './tasksService.ts';
import { tanjiroToolDeclarations } from './geminiService.ts';
import {
  generateDeviceUuid,
  detectDeviceType,
  markCurrentDevice,
  mergeRecordsByUpdatedAt,
  pickNewerSection,
  formatDeviceSerialId,
  buildInitialDeviceName,
} from './sheetsSyncService.ts';
import {
  isNewVersionAvailable,
  extractRemoteVersion,
} from '../hooks/useAppAutoUpdate.ts';

test('parseVoiceIntent classifies calendar intents correctly', () => {
  const result = parseVoiceIntent('Agendar estudo de Python hoje às 19h');
  assert.equal(result.intent, 'calendar');
  assert.equal(result.extractedTime, '19h');
});

test('parseVoiceIntent classifies task intents correctly', () => {
  const result = parseVoiceIntent('Criar tarefa resolver exercícios de Lógica');
  assert.equal(result.intent, 'task');
  assert.ok(result.cleanedText.includes('exercícios'));
});

test('parseVoiceIntent classifies note intents correctly', () => {
  const result = parseVoiceIntent('Anotar no bloco de notas a reflexão do devocional');
  assert.equal(result.intent, 'note');
});

test('CALENDAR_CATEGORY_COLORS maps categories to proper color IDs', () => {
  assert.equal(CALENDAR_CATEGORY_COLORS.especializacao, '2'); // Sage / Verde Haori
  assert.equal(CALENDAR_CATEGORY_COLORS.faculdade, '5');      // Banana / Amarelo
  assert.equal(CALENDAR_CATEGORY_COLORS.rotina, '6');         // Laranja
  assert.equal(CALENDAR_CATEGORY_COLORS.devocional, '1');     // Lavanda
});

test('tanjiroToolDeclarations has all expected tool declarations', () => {
  assert.ok(tanjiroToolDeclarations.length > 0);
  const toolGroup = tanjiroToolDeclarations[0];
  assert.ok(toolGroup.functionDeclarations);
  
  const functionNames = toolGroup.functionDeclarations.map(f => f.name);
  assert.ok(functionNames.includes('criarEventoCalendario'));
  assert.ok(functionNames.includes('listarEventosCalendario'));
  assert.ok(functionNames.includes('criarTarefaGoogle'));
  assert.ok(functionNames.includes('listarTarefasGoogle'));
  assert.ok(functionNames.includes('salvarNotaRapida'));
});

test('bot user agents are correctly flagged by automated regex', () => {
  const isAutomated = (ua: string) => /HeadlessChrome|playwright|puppeteer|selenium|bot|spider|crawler/i.test(ua);
  assert.ok(isAutomated('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/155.0.8059.12'));
  assert.ok(isAutomated('Playwright/1.40.0 (Ubuntu)'));
  assert.equal(isAutomated('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:159.0) Gecko/20100101 Firefox/159.0'), false);
  assert.equal(isAutomated('Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36'), false);
});

test('mobile user agents identify as mobile device role', () => {
  const detectRole = (ua: string) => /android|iphone|ipad|mobile/i.test(ua) ? 'mobile' : 'notebook';
  assert.equal(detectRole('Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36'), 'mobile');
  assert.equal(detectRole('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'mobile');
  assert.equal(detectRole('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:159.0) Gecko/20100101 Firefox/159.0'), 'notebook');
});

test('generateDeviceUuid produces a valid RFC4122 UUID', () => {
  const uuid1 = generateDeviceUuid();
  const uuid2 = generateDeviceUuid();
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  assert.match(uuid1, uuidRegex);
  assert.match(uuid2, uuidRegex);
  assert.notEqual(uuid1, uuid2);
});

test('detectDeviceType distinguishes PWA vs browser across mobile and desktop', () => {
  const androidUa = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36';
  const desktopUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36';

  assert.equal(detectDeviceType(androidUa, true), 'mobile_pwa');
  assert.equal(detectDeviceType(androidUa, false), 'mobile_web');
  assert.equal(detectDeviceType(desktopUa, true), 'desktop_pwa');
  assert.equal(detectDeviceType(desktopUa, false), 'desktop_web');
});

test('markCurrentDevice sets isCurrent exclusively on matching device id', () => {
  const devices = [
    { id: '11111111-1111-4111-8111-111111111111', name: 'Notebook do Leivas' },
    { id: '22222222-2222-4222-8222-222222222222', name: 'Notebook do Leivas' },
    { id: '33333333-3333-4333-8333-333333333333', name: 'Celular do Leivas' },
  ];

  const onMobile = markCurrentDevice(devices, '33333333-3333-4333-8333-333333333333');
  assert.equal(onMobile.filter((d) => d.isCurrent).length, 1);
  assert.equal(onMobile[0].isCurrent, false);
  assert.equal(onMobile[1].isCurrent, false);
  assert.equal(onMobile[2].isCurrent, true);
});

test('mergeRecordsByUpdatedAt keeps newest ISO updatedAt and respects tombstones', () => {
  const local = [
    { id: 't1', title: 'Local Older', updatedAt: '2026-11-30T10:00:00.000Z' },
    { id: 't2', title: 'Local Newer', updatedAt: '2026-11-30T12:00:00.000Z' },
    { id: 't3', title: 'Deleted Remotely', updatedAt: '2026-11-30T09:00:00.000Z' },
  ];
  const remote = [
    { id: 't1', title: 'Remote Newer', updatedAt: '2026-11-30T11:00:00.000Z' },
    { id: 't2', title: 'Remote Older', updatedAt: '2026-11-30T10:30:00.000Z' },
    { id: 't4', title: 'Remote Added', updatedAt: '2026-11-30T12:15:00.000Z' },
  ];
  const remoteDeleted = { t3: '2026-11-30T11:30:00.000Z' };

  const merged = mergeRecordsByUpdatedAt(local, remote, remoteDeleted, {});
  const byId = new Map(merged.map((m) => [m.id, m.title]));
  assert.equal(byId.get('t1'), 'Remote Newer');
  assert.equal(byId.get('t2'), 'Local Newer');
  assert.equal(byId.has('t3'), false);
  assert.equal(byId.get('t4'), 'Remote Added');
});

test('pickNewerSection chooses section with newer updatedAt timestamp', () => {
  const olderLocal = pickNewerSection(1500, '2026-11-30T09:00:00.000Z', 1750, '2026-11-30T10:00:00.000Z');
  assert.equal(olderLocal.value, 1750);
  assert.equal(olderLocal.fromRemote, true);

  const newerLocal = pickNewerSection(1900, '2026-11-30T11:00:00.000Z', 1750, '2026-11-30T10:00:00.000Z');
  assert.equal(newerLocal.value, 1900);
  assert.equal(newerLocal.fromRemote, false);
});

test('formatDeviceSerialId generates deterministic #XXXX-XXXX code from device UUID', () => {
  assert.equal(
    formatDeviceSerialId('a3f91b2c-4d5e-4123-9abc-def012345678'),
    '#A3F9-1B2C'
  );
  assert.equal(formatDeviceSerialId('ab12'), '#AB12-0000');
});

test('buildInitialDeviceName detects mobile models from Client Hints or UA and names desktop cleanly', () => {
  assert.equal(
    buildInitialDeviceName({
      userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/125.0 Mobile Safari/537.36',
      model: 'moto g47 5G',
      platform: 'Android',
      isMobile: true,
    }),
    'Motorola Moto g47 5G'
  );

  assert.equal(
    buildInitialDeviceName({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S928B Build/UP1A) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36',
      isMobile: true,
    }),
    'Samsung SM-S928B'
  );

  assert.equal(
    buildInitialDeviceName({
      userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/125.0 Mobile Safari/537.36',
      isMobile: true,
    }),
    'Celular Android'
  );

  assert.equal(
    buildInitialDeviceName({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      isMobile: true,
    }),
    'iPhone'
  );

  assert.equal(
    buildInitialDeviceName({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36',
      platform: 'Windows',
      isMobile: false,
    }),
    'Notebook Windows'
  );

  assert.equal(
    buildInitialDeviceName({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      platform: 'macOS',
      isMobile: false,
    }),
    'MacBook'
  );
});

test('isNewVersionAvailable and extractRemoteVersion detect new app builds safely', () => {
  assert.equal(
    extractRemoteVersion({ version: '2026-11-30T19:10:00.000Z' }),
    '2026-11-30T19:10:00.000Z'
  );
  assert.equal(
    extractRemoteVersion({ buildTime: '2026-11-30T19:12:00.000Z' }),
    '2026-11-30T19:12:00.000Z'
  );
  assert.equal(extractRemoteVersion(null), '');

  assert.equal(
    isNewVersionAvailable('2026-11-30T19:00:00.000Z', '2026-11-30T19:10:00.000Z'),
    true
  );
  assert.equal(
    isNewVersionAvailable('2026-11-30T19:00:00.000Z', '2026-11-30T19:00:00.000Z'),
    false
  );
  assert.equal(isNewVersionAvailable('', '2026-11-30T19:10:00.000Z'), false);
  assert.equal(isNewVersionAvailable('2026-11-30T19:00:00.000Z', ''), false);
});


