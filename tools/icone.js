/* meridian - genera le icone PNG dell'app dal marchio in docs/identita (palette predefinita) */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const icona = fs.readFileSync(path.join(ROOT, 'docs/identita/meridian-icona.svg'), 'utf8');
const marchioNeg = fs.readFileSync(path.join(ROOT, 'docs/identita/meridian-marchio-negativo.svg'), 'utf8');
const SFONDO = '#141B2D';
const USCITE = [
  { file: 'img/favicon-32.png', size: 32, html: icona },
  { file: 'img/icon-192.png', size: 192, html: icona },
  { file: 'img/icon-512.png', size: 512, html: icona },
  { file: 'img/apple-touch-icon.png', size: 180, html: '<div style="background:' + SFONDO + ';width:100%;height:100%;display:flex;align-items:center;justify-content:center">' + marchioNeg.replace('<svg ', '<svg width="78%" height="78%" ') + '</div>' },
  /* maskable: fondo pieno e marchio entro la zona sicura (60% centrale) */
  { file: 'img/icon-maskable-512.png', size: 512, html: '<div style="background:' + SFONDO + ';width:100%;height:100%;display:flex;align-items:center;justify-content:center">' + marchioNeg.replace('<svg ', '<svg width="60%" height="60%" ') + '</div>' }
];
(async () => {
  const browser = await chromium.launch();
  for (const u of USCITE) {
    const page = await browser.newPage({ viewport: { width: u.size, height: u.size }, deviceScaleFactor: 1 });
    await page.setContent('<html><body style="margin:0;width:' + u.size + 'px;height:' + u.size + 'px;overflow:hidden;background:transparent">' + (u.html.startsWith('<svg') ? u.html.replace('<svg ', '<svg style="display:block;width:100%;height:100%" ') : u.html) + '</body></html>');
    await page.screenshot({ path: path.join(ROOT, u.file), omitBackground: true });
    await page.close();
    console.log('creato ' + u.file);
  }
  await browser.close();
})();
