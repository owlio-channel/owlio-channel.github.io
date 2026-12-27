// Adds audio track + localized thumbnail in YouTube Studio (page studio.youtube.com/video/<id>/translations).
// Paste with javascript_tool, then: __lang('<slug>','de') ; poll window.__st. Never overwrites existing audio/thumbnail.
window.__lang = async (slug, l) => {
  const NAMES = {de:['Deutsch','German'], ru:['Russisch','Russian'], ar:['Arabisch','Arabic']}[l];
  const BASE = 'https://raw.githubusercontent.com/owlio-channel/owlio-channel.github.io/studio-media/';
  const say = m => { window.__st = l + ': ' + m; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, what, ms = 60000) => { const t = Date.now(); for (;;) { const v = f(); if (v) return v;
    if (Date.now() - t > ms) throw Error('timeout ' + what); await sleep(400); } };
  const vis = e => e && e.offsetHeight > 0;
  const btn = (root, re) => [...root.querySelectorAll('button')].find(b => vis(b) && !b.disabled &&
    b.getAttribute('aria-disabled') !== 'true' && re.test(b.innerText.trim()));
  const row = () => [...document.querySelectorAll('ytgn-video-translation-row')]
    .find(r => NAMES.includes(r.innerText.trim().split(/[\t\n]/)[0].trim()));
  const cells = () => [...row().querySelectorAll('td')];
  const get = async (n, type) => { const r = await fetch(BASE + n, {cache: 'no-store'}); if (!r.ok) throw Error(n + ' HTTP ' + r.status);
    return new File([await r.blob()], n, {type}); };
  const put = (i, f) => { const d = new DataTransfer(); d.items.add(f); i.files = d.files;
    i.dispatchEvent(new Event('change', {bubbles: true, composed: true})); };
  try {
    say('loading files');
    const thumb = await get(`${slug}.thumb.${l}.jpg`, 'image/jpeg'), voice = await get(`${slug}.voice.${l}.mp3`, 'audio/mpeg');
    await until(row, 'row');
    const c = cells(), needA = /^[–-]?$/.test(c[1].innerText.trim()), needT = !c[4].querySelector('img') && /^[–-]?$/.test(c[4].innerText.trim());
    if (!needA && !needT) return say('DONE already there');
    say('open dialog');
    (row().querySelector('#language-name, a, button') || c[0].firstElementChild || c[0]).click();
    const dlg = await until(() => [...document.querySelectorAll('ytgn-language-dialog')].find(d =>
      [...d.querySelectorAll('button')].some(vis)), 'dialog', 15000);
    await sleep(1500);
    if (!NAMES.some(n => dlg.innerText.trim().startsWith(n))) throw Error('wrong dialog: ' + dlg.innerText.trim().slice(0, 30));
    if (needT) { say('thumbnail'); put(dlg.querySelector('#file-loader'), thumb); await until(() => btn(dlg, /^(Aktualisieren|Update)$/), 'update button'); }
    if (needA) {
      say('audio');
      const add = [...dlg.querySelectorAll('button')].filter(b => vis(b) && /^(Hinzufügen|Add)$/.test(b.innerText.trim())).pop();
      add.click();
      const ad = await until(() => document.querySelector('ytgn-audio-upload-dialog'), 'audio dialog', 15000);
      await sleep(1000);
      if (!NAMES.some(n => ad.innerText.includes(n))) throw Error('wrong audio dialog');
      put(ad.querySelector('#audio-file-loader'), voice);
      (await until(() => btn(ad, /^(Veröffentlichen|Publish)$/), 'publish button')).click();
      say('uploading audio');
      await until(() => !vis(ad.querySelector('#audio-file-loader')?.parentElement) && ![...ad.querySelectorAll('button')].some(vis), 'audio upload', 180000);
      await sleep(1500);
    }
    if (needT) { say('saving'); (await until(() => btn(dlg, /^(Aktualisieren|Update)$/), 'update button')).click(); }
    else dlg.querySelector('[aria-label="Schließen"],[aria-label="Close"]')?.click();
    await until(() => ![...dlg.querySelectorAll('button')].some(vis), 'dialog close', 60000);
    await sleep(3000);
    say('DONE ' + row().innerText.replace(/\s+/g, ' ') + ' thumb:' + !!cells()[4].querySelector('img'));
  } catch (e) { say('ERROR ' + e.message + ' (last: ' + window.__st + ')'); }
};
