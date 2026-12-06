// Funzione Netlify: unico punto che parla con GitHub. Il token non arriva mai al browser.
const crypto = require('crypto');

const ALLOWED = [
  /^contents\/_config\.yml$/,
  /^contents\/_posts$/,
  /^contents\/_posts\/[\w.-]+\.md$/,
  /^contents\/_data\/[\w.-]+\.yml$/
];
const hash = s => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
const reply = (statusCode, obj) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, { message: 'Metodo non consentito.' });

  const { ADMIN_PASSWORD, GITHUB_TOKEN, GITHUB_REPO } = process.env;
  const branch = process.env.GITHUB_BRANCH || 'master';
  if (!ADMIN_PASSWORD || !GITHUB_TOKEN || !GITHUB_REPO) {
    return reply(500, { message: 'Su Netlify mancano le variabili ADMIN_PASSWORD, GITHUB_TOKEN o GITHUB_REPO.' });
  }
  if (!same(event.headers['x-admin-password'] || '', ADMIN_PASSWORD)) {
    return reply(401, { message: 'Password errata.' });
  }

  let req;
  try { req = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { message: 'Richiesta non valida.' }); }
  const { method, path, body } = req;
  if (!['GET', 'PUT', 'DELETE'].includes(method) || !ALLOWED.some(r => r.test(path || ''))) {
    return reply(400, { message: 'Operazione non consentita.' });
  }

  const init = {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      'User-Agent': 'pop-jones-admin',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  };
  if (method !== 'GET') {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify({
      message: String((body && body.message) || 'Admin'),
      content: body && body.content,
      sha: body && body.sha,
      branch
    });
  }
  const url = `https://api.github.com/repos/${GITHUB_REPO}/${path}` + (method === 'GET' ? `?ref=${encodeURIComponent(branch)}` : '');

  try {
    const r = await fetch(url, init);
    const text = await r.text();
    if (r.status === 401 || r.status === 403) {
      return reply(502, { message: 'GitHub ha rifiutato il token (controlla GITHUB_TOKEN e il permesso Contents: Read and write).' });
    }
    return { statusCode: r.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: text || '{}' };
  } catch (e) {
    return reply(502, { message: 'Impossibile contattare GitHub.' });
  }
};
