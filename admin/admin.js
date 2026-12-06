(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const ident = window.netlifyIdentity;

/* ---------- utilità DOM ---------- */
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  let val;
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'value') val = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  if (val !== undefined) e.value = val;
  return e;
};
let tt;
const toast = (msg, err) => {
  const t = $('#toast'); t.textContent = msg; t.className = err ? 'err' : ''; t.hidden = false;
  clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), err ? 7000 : 4500);
};
const run = async (btn, fn) => {
  btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.message, true); } finally { btn.disabled = false; }
};
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const today = () => new Date().toLocaleDateString('sv-SE');

/* ---------- chiamate alla funzione Netlify (che parla con GitHub) ---------- */
const call = async (method, path, body) => {
  const user = ident && ident.currentUser();
  if (!user) throw new Error('Sessione scaduta: accedi di nuovo.');
  let jwt;
  try { jwt = await user.jwt(); } catch (e) { throw new Error('Sessione scaduta: accedi di nuovo.'); }
  let r;
  try {
    r = await fetch('/.netlify/functions/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + jwt },
      body: JSON.stringify({ method, path, body })
    });
  } catch (e) { throw new Error('Impossibile contattare il server. Sei online?'); }
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) {
    const m = (j && j.message) || '';
    if (r.status === 401) { setTimeout(() => ident.logout(), 1500); throw new Error(m || 'Sessione scaduta: accedi di nuovo.'); }
    throw new Error(r.status === 404 && !m ? 'Funzione admin non trovata: il sito va pubblicato su Netlify (non funziona in locale con jekyll serve).'
      : r.status === 409 || r.status === 422 ? `Conflitto: il file è cambiato o esiste già. Ricarica la pagina. ${m}`
      : m || `Errore ${r.status}`);
  }
  return j;
};
const enc = s => { let b = ''; new TextEncoder().encode(s).forEach(x => (b += String.fromCharCode(x))); return btoa(b); };
const dec = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
const getFile = async p => { const j = await call('GET', 'contents/' + p); return { sha: j.sha, path: j.path, text: dec(j.content) }; };
const putFile = (p, text, sha, msg) => call('PUT', 'contents/' + p, { message: msg, content: enc(text), sha });
const delFile = (p, sha, msg) => call('DELETE', 'contents/' + p, { message: msg, sha });
const loadYaml = async p => jsyaml.load((await getFile(p)).text);
const dump = o => jsyaml.dump(o, { lineWidth: -1, noRefs: true });
const DONE = 'Salvato su GitHub. Netlify aggiorna il sito in 1-2 minuti.';

/* ---------- login (Netlify Identity) ---------- */
function login() {
  $('#logout').hidden = true; $('#who').textContent = '';
  const btn = h('button', { type: 'button', onclick: () => ident.open('login') }, 'Accedi');
  app.replaceChildren(h('div', { class: 'card' }, h('h1', {}, 'Accedi'),
    h('p', { class: 'muted' }, 'Entra con l\'email e la password del tuo utente Netlify Identity (quello invitato dall\'amministratore del sito).'),
    h('div', { class: 'row-actions' }, btn)));
  ident.open('login'); // si apre da solo; il pulsante resta per riaprirlo se lo chiudi
}

/* ---------- editor generico per i file in _data ---------- */
const isPrim = v => v === null || typeof v !== 'object';
const blank = v => Array.isArray(v) ? v.map(blank) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)])) : typeof v === 'number' ? 0 : '';
const HINT = { corretta: 'corretta (0 = prima risposta, 1 = seconda…)', progresso: 'progresso (0-100)', voti: 'voti (numero)' };
const LONG = new Set(['testo', 'bio', 'risposta', 'summary']);
const TPL = { commenti: { nome: '', data: '', testo: '' }, uscite: { data: '', titolo: '', nota: '', categoria: 'Film' } };

function leaf(v, key) {
  let input;
  if (typeof v === 'number') input = h('input', { type: 'number', value: v });
  else if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) input = h('input', { type: 'color', value: v });
  else if (LONG.has(key) || (typeof v === 'string' && (v.length > 80 || v.includes('\n')))) input = h('textarea', { value: v });
  else input = h('input', { type: 'text', value: v == null ? '' : v });
  const get = () => (typeof v === 'number' ? Number(input.value) : input.value);
  return { el: key ? h('div', {}, h('label', {}, HINT[key] || key.replace(/_/g, ' ')), input) : input, get };
}
function node(v, key, tpl) {
  if (Array.isArray(v)) return arr(v, key, tpl);
  if (v && typeof v === 'object') return obj(v, key);
  return leaf(v, key);
}
function obj(v, key) {
  const kids = Object.entries(v).map(([k, x]) => [k, node(x, k)]);
  const box = key ? h('fieldset', {}, h('legend', {}, key)) : h('div');
  kids.forEach(([, n]) => box.append(n.el));
  return { el: box, get: () => Object.fromEntries(kids.map(([k, n]) => [k, n.get()])) };
}
function arr(v, key, tplOv) {
  const tpl = tplOv !== undefined ? tplOv : v.length ? blank(v[0]) : '';
  const prim = isPrim(tpl);
  const list = h('div', { class: prim ? '' : 'list' });
  const move = (w, d) => {
    if (d < 0 && w.previousElementSibling) list.insertBefore(w, w.previousElementSibling);
    if (d > 0 && w.nextElementSibling) list.insertBefore(w.nextElementSibling, w);
  };
  const add = val => {
    const n = node(val, null);
    let w;
    if (prim) {
      w = h('div', { class: 'prim' }, n.el,
        h('button', { type: 'button', class: 'ghost', title: 'Su', onclick: () => move(w, -1) }, '↑'),
        h('button', { type: 'button', class: 'ghost', title: 'Giù', onclick: () => move(w, 1) }, '↓'),
        h('button', { type: 'button', class: 'danger', title: 'Elimina', onclick: () => w.remove() }, '×'));
    } else {
      w = h('div', { class: 'item' }, n.el, h('div', { class: 'bar' }, h('span'),
        h('span', {},
          h('button', { type: 'button', class: 'ghost', onclick: () => move(w, -1) }, '↑ Su'),
          h('button', { type: 'button', class: 'ghost', onclick: () => move(w, 1) }, '↓ Giù'),
          h('button', { type: 'button', class: 'danger', onclick: () => confirm('Eliminare questa voce?') && w.remove() }, 'Elimina'))));
    }
    w._get = n.get; list.append(w);
  };
  v.forEach(add);
  const el = h(key ? 'fieldset' : 'div', {}, key ? h('legend', {}, key) : null, list,
    h('button', { type: 'button', class: 'ghost', onclick: () => add(structuredClone(tpl)) }, '+ Aggiungi'));
  return { el, get: () => [...list.children].map(w => w._get()) };
}

/* ---------- articoli ---------- */
const parsePost = t => {
  const m = t.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { fm: jsyaml.load(m[1]) || {}, body: m[2].replace(/^\r?\n/, '') } : { fm: {}, body: t };
};
const buildPost = (fm, body) => `---\n${dump(fm)}---\n\n${body.trim()}\n`;

async function postsList(box, go) {
  const files = (await call('GET', 'contents/_posts')).filter(f => f.name.endsWith('.md')).sort((a, b) => b.name.localeCompare(a.name));
  const rows = await Promise.all(files.map(async f => ({ f, fm: parsePost((await getFile(f.path)).text).fm })));
  box.replaceChildren(h('h1', {}, 'Articoli'),
    h('div', { class: 'row-actions' }, h('button', { onclick: () => go('new') }, '+ Nuovo articolo')),
    rows.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Data', 'Titolo', 'Categoria', 'Autore', ''].map(x => h('th', {}, x)))),
      h('tbody', {}, rows.map(({ f, fm }) => h('tr', {},
        h('td', {}, f.name.slice(0, 10)), h('td', {}, fm.title || f.name), h('td', {}, h('span', { class: 'tag' }, fm.category || '')),
        h('td', {}, fm.author || ''), h('td', {}, h('button', { class: 'ghost', onclick: () => go('post:' + f.path) }, 'Modifica'))))))
      : h('p', { class: 'muted' }, 'Nessun articolo.'));
}

async function postEditor(box, go, path) {
  const [pal, firme] = await Promise.all([loadYaml('_data/palette.yml'), loadYaml('_data/firme.yml').catch(() => [])]);
  let fm = { title: '', category: 'Libri', author: firme[0] ? firme[0].nome : '', summary: '', cover: pal[0] }, body = '', sha = null, date = today();
  if (path) { const f = await getFile(path); sha = f.sha; ({ fm, body } = parsePost(f.text)); date = path.split('/').pop().slice(0, 10); }
  const covers = pal.slice(); const cur = JSON.stringify(fm.cover || pal[0]);
  if (!covers.some(c => JSON.stringify(c) === cur)) covers.unshift(fm.cover);
  const sel = Math.max(0, covers.findIndex(c => JSON.stringify(c) === cur));
  const F = {
    title: h('input', { type: 'text', value: fm.title || '' }),
    date: h('input', { type: 'date', value: date }),
    category: h('select', {}, ['Libri', 'Film', 'Serie'].map(c => h('option', {}, c))),
    author: h('input', { type: 'text', list: 'aut', value: fm.author || '' }),
    summary: h('textarea', { value: fm.summary || '' }),
    body: h('textarea', { class: 'body', value: body })
  };
  F.category.value = fm.category || 'Libri';
  const sw = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Colori copertina' }, covers.map((c, i) =>
    h('label', {}, h('input', Object.assign({ type: 'radio', name: 'cv', value: i }, i === sel ? { checked: true } : {})),
      h('span', { class: 'sw', style: `background:${c[0]}` }, h('i', { style: `background:${c[1]}` })))));
  const save = h('button', { type: 'button' }, 'Salva');
  save.onclick = () => run(save, async () => {
    const title = F.title.value.trim(), d = F.date.value;
    if (!title || !d) throw new Error('Titolo e data sono obbligatori.');
    const next = { ...fm, title, category: F.category.value, author: F.author.value.trim(), summary: F.summary.value.trim(), cover: covers[+(sw.querySelector('input:checked')?.value || 0)] };
    const text = buildPost(next, F.body.value);
    const msg = (path ? 'Admin: modifica articolo ' : 'Admin: nuovo articolo ') + title;
    const target = path ? '_posts/' + d + '-' + path.split('/').pop().replace(/^\d{4}-\d{2}-\d{2}-/, '') : '_posts/' + d + '-' + slug(title) + '.md';
    const res = await putFile(target, text, path && target === path ? sha : null, msg);
    if (path && target !== path) await delFile(path, sha, msg);
    path = target; sha = res.content.sha; fm = next;
    toast(DONE + (new Date(d) > new Date() ? ' Attenzione: la data è futura, l\'articolo comparirà solo dopo un nuovo aggiornamento del sito a partire da quel giorno.' : ''));
  });
  const del = path ? h('button', { type: 'button', class: 'danger', onclick: e => { if (confirm('Eliminare definitivamente questo articolo?')) run(e.target, async () => { await delFile(path, sha, 'Admin: elimina articolo ' + fm.title); toast('Articolo eliminato. ' + DONE.slice(DONE.indexOf('Netlify'))); go('posts'); }); } }, 'Elimina') : null;
  box.replaceChildren(h('h1', {}, path ? 'Modifica articolo' : 'Nuovo articolo'),
    h('label', {}, 'Titolo'), F.title,
    h('div', { class: 'grid2' }, h('div', {}, h('label', {}, 'Categoria'), F.category), h('div', {}, h('label', {}, 'Data'), F.date)),
    h('label', {}, 'Autore'), F.author, h('datalist', { id: 'aut' }, firme.map(a => h('option', { value: a.nome }))),
    h('label', {}, 'Riassunto (compare nelle anteprime)'), F.summary,
    h('label', {}, 'Copertina'), sw,
    h('label', {}, 'Testo (Markdown: paragrafi separati da una riga vuota, *corsivo*, **grassetto**)'), F.body,
    h('div', { class: 'row-actions' }, save, del, h('button', { type: 'button', class: 'ghost', onclick: () => go('posts') }, 'Torna agli articoli')));
}

/* ---------- contenuti e impostazioni ---------- */
const DATA = [['classifiche', 'Classifiche'], ['rubriche', 'Rubriche'], ['uscite', 'Uscite della settimana'], ['ora', 'Sto leggendo e guardando'],
  ['scaffale', 'Scaffale'], ['verdetti', 'Verdetti rapidi'], ['video', 'Video'], ['sondaggio', 'Sondaggio'], ['quiz', 'Quiz'], ['firme', 'Le firme'],
  ['faq', 'Domande frequenti'], ['commenti', 'Commenti'], ['citazione', 'Citazione'], ['about', 'About Me'], ['palette', 'Colori copertine']];

async function dataEditor(box, file, title) {
  const path = `_data/${file}.yml`, f = await getFile(path);
  const ed = node(jsyaml.load(f.text), null, TPL[file]);
  let sha = f.sha;
  const save = h('button', { type: 'button' }, 'Salva');
  save.onclick = () => run(save, async () => { const r = await putFile(path, dump(ed.get()), sha, 'Admin: aggiorna ' + title); sha = r.content.sha; toast(DONE); });
  box.replaceChildren(h('h1', {}, title), ed.el, h('div', { class: 'row-actions' }, save));
}
async function configEditor(box) {
  const f = await getFile('_config.yml'); let sha = f.sha;
  const ta = h('textarea', { class: 'raw', value: f.text, spellcheck: 'false' });
  const save = h('button', { type: 'button' }, 'Salva');
  save.onclick = () => run(save, async () => {
    try { jsyaml.load(ta.value); } catch (e) { throw new Error('YAML non valido: ' + e.message); }
    const r = await putFile('_config.yml', ta.value.replace(/\s*$/, '\n'), sha, 'Admin: aggiorna impostazioni'); sha = r.content.sha; toast(DONE);
  });
  box.replaceChildren(h('h1', {}, 'Impostazioni del sito'),
    h('p', { class: 'muted' }, 'Titolo, sottotitolo, evento nella barra in alto, indirizzo del sito. Un errore qui può bloccare la pubblicazione: modifica solo i valori.'),
    ta, h('div', { class: 'row-actions' }, save));
}

/* ---------- shell ---------- */
function main() {
  const u = ident.currentUser(); $('#who').textContent = (u && u.email) || ''; $('#logout').hidden = false;
  const box = h('div', { class: 'content' });
  const link = (key, t) => h('a', { role: 'button', tabindex: 0, 'data-k': key, onclick: () => go(key),
    onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(key); } } }, t);
  const side = h('nav', { class: 'side', 'aria-label': 'Sezioni' }, link('posts', 'Articoli'), link('new', 'Nuovo articolo'),
    h('h4', {}, 'Contenuti'), DATA.map(([k, t]) => link('data:' + k, t)), h('h4', {}, 'Sito'), link('config', 'Impostazioni'));
  app.replaceChildren(h('div', { class: 'layout' }, side, box));
  async function go(key) {
    const k0 = key.startsWith('post:') ? 'posts' : key;
    side.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.k === k0));
    box.replaceChildren(h('p', { class: 'muted' }, 'Caricamento…'));
    try {
      if (key === 'posts') await postsList(box, go);
      else if (key === 'new') await postEditor(box, go, null);
      else if (key.startsWith('post:')) await postEditor(box, go, key.slice(5));
      else if (key === 'config') await configEditor(box);
      else { const k = key.slice(5); await dataEditor(box, k, DATA.find(d => d[0] === k)[1]); }
    } catch (e) { box.replaceChildren(h('h1', {}, 'Errore'), h('p', {}, e.message)); }
    window.scrollTo(0, 0);
  }
  go('posts');
}

$('#logout').onclick = () => ident.logout();
if (!window.jsyaml) app.replaceChildren(h('p', {}, 'Impossibile caricare la libreria YAML (js-yaml). Controlla la connessione e ricarica.'));
else if (!ident) app.replaceChildren(h('p', {}, 'Impossibile caricare Netlify Identity. Controlla la connessione e ricarica.'));
else {
  let started = false;
  ident.on('init', user => { started = true; user ? main() : login(); });
  ident.on('login', () => { ident.close(); main(); });
  ident.on('logout', () => login());
  ident.on('error', e => toast((e && e.message) || 'Errore di accesso.', true));
  ident.init();
  setTimeout(() => { if (!started) login(); }, 4000);
}
})();
