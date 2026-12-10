// Element-level captures of the live StageWrite 2 app (origin/main build).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const URL = 'https://intouchktakizawa.github.io/stagewrite-ai/';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const mode = process.argv[3] || 'desk'; // desk | light | mobile
const mobile = mode === 'mobile';
const theme = mode === 'light' ? 'light' : 'dark';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await browser.newContext({ viewport: mobile ? { width: 430, height: 932 } : { width: 1440, height: 900 }, deviceScaleFactor: mobile ? 3 : 2, isMobile: mobile, hasTouch: mobile, colorScheme: theme });
await ctx.addInitScript((t) => { try { if (!sessionStorage.getItem('i')) { localStorage.clear(); sessionStorage.setItem('i', '1'); } localStorage.setItem('sw2:theme', t); } catch {} }, theme);
const p = await ctx.newPage();
await p.goto(URL, { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '::-webkit-scrollbar{display:none} *{scrollbar-width:none} *{caret-color:transparent!important}' });
await p.waitForTimeout(1200);
const W = (ms) => p.waitForTimeout(ms);
const hideTransport = (h) => p.evaluate((h) => { for (const q of ['.transport', '.topbar']) { const t = document.querySelector(q); if (t) t.style.visibility = h ? 'hidden' : ''; } }, h);
const el = async (sel, name, nth = 0) => { await hideTransport(true); const l = p.locator(sel).nth(nth); await l.scrollIntoViewIfNeeded(); await W(350); await l.screenshot({ path: `${out}/${name}.png` }); await hideTransport(false); console.log('el', name); };
const view = async (name) => { await p.evaluate(() => window.scrollTo(0, 0)); await W(300); await p.screenshot({ path: `${out}/${name}.png` }); console.log('view', name); };
const tab = async (label) => { await p.locator(mobile ? 'nav.tabbar button.tab' : 'nav.rail button.tab', { hasText: label }).first().click(); await W(800); };
const gen = async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.locator('button.btn.primary.big').first().click(); await W(1400); };
const chip = async (group, label) => { await p.locator(`[aria-label="${group}"] button.chip`, { hasText: label }).first().click(); await W(300); };

if (mode === 'desk') {
  await view('win_write_0');
  await el('section.card', 'card_chords_0');
  const looks = [['Pop', 'Uplifting'], ['Cinematic', 'Dreamy'], ['Jazz', 'Chill'], ['Rock', 'Dark'], ['Lo-fi', 'Bittersweet'], ['Cinematic', 'Tense']];
  for (let i = 0; i < looks.length; i++) {
    try { await chip('Genre', looks[i][0]); await chip('Mood', looks[i][1]); } catch (e) { console.log('chip', e.message); }
    await gen(); await view(`win_write_${i + 1}`); await el('section.card', `card_chords_${i + 1}`);
  }
  await el('section.card', 'card_vibe', 1);
  // lock + regenerate
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.locator('.lock-btn').nth(1).click(); await W(500); await el('section.card', 'card_locked_0');
  await gen(); await el('section.card', 'card_locked_1'); await gen(); await el('section.card', 'card_locked_2');
  await view('win_write_locked');
  // chord editor sheet
  await p.locator('.chord-grid > *').first().click(); await W(1100);
  await p.screenshot({ path: `${out}/win_editor.png` });
  const dlg = p.locator('[role="dialog"], .sheet, .editor-sheet').first();
  try { await dlg.screenshot({ path: `${out}/editor.png` }); console.log('el editor'); } catch (e) { console.log('editor el fail', e.message); }
  await p.keyboard.press('Escape'); await W(700);
  // play: playhead moving across chords
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.locator('.play-btn').click(); await W(1500);
  for (let i = 0; i < 16; i++) { await p.screenshot({ path: `${out}/play_write_${String(i).padStart(2, '0')}.png` }); await W(220); }
  await p.locator('.play-btn').click(); await W(500);
  // Band
  await tab('Band'); await view('win_band');
  await el('div.grid-2 > section.card', 'band_instrument', 0);
  await el('div.grid-2 > section.card', 'band_tempo', 1);
  await el('section.card:has(.drum-grid)', 'band_drums');
  await el('section.card:has(.mixer)', 'band_mixer');
  await p.locator('.play-btn').click(); await W(1500);
  await p.locator('section.card:has(.drum-grid)').scrollIntoViewIfNeeded();
  await hideTransport(true);
  for (let i = 0; i < 12; i++) { await p.locator('section.card:has(.drum-grid)').screenshot({ path: `${out}/play_drums_${String(i).padStart(2, '0')}.png` }); await W(120); }
  await hideTransport(false);
  await p.locator('.play-btn').click(); await W(400);
  // Learn
  await tab('Learn'); await view('win_learn');
  await el('div.stat-row', 'learn_stats');
  await el('section.card.tension', 'learn_tension');
  await el('div.grid-2 > section.card', 'learn_chordbychord', 0);
  await el('div.grid-2 > section.card', 'learn_ideas', 1);
  await el('section.card:has(.sheet-diagrams)', 'learn_sheet');
  await tab('Tune'); await view('win_tune'); try { await el('section.card', 'tune_card'); } catch {}
  await tab('Songs'); await view('win_songs'); await el('section.card', 'songs_actions');
  await tab('Write');
} else if (mode === 'light') {
  await view('light_write_0');
  await chip('Genre', 'Cinematic'); await chip('Mood', 'Dreamy'); await gen(); await view('light_write_1');
  await el('section.card', 'light_card_chords');
  await tab('Band'); await view('light_band');
  await tab('Learn'); await view('light_learn');
} else {
  await view('m_write_0');
  await chip('Genre', 'Cinematic'); await chip('Mood', 'Dreamy'); await gen(); await view('m_write_1');
  await gen(); await view('m_write_2');
  await p.locator('.chord-grid > *').first().click(); await W(1100); await p.screenshot({ path: `${out}/m_editor.png` }); await p.keyboard.press('Escape'); await W(600);
  await tab('Band'); await view('m_band'); await p.evaluate(() => window.scrollTo(0, 900)); await W(300); await p.screenshot({ path: `${out}/m_band_drums.png` });
  await tab('Learn'); await view('m_learn');
  await tab('Tune'); await view('m_tune');
}
await browser.close();
