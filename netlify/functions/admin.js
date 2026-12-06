// Funzione Netlify: unico punto che parla con GitHub. Il token non arriva mai al browser.
const ALLOWED = [
  /^contents\/_config\.yml$/,
  /^contents\/_posts$/,
  /^contents\/_posts\/[\w.-]+\.md$/,
  /^contents\/_data\/[\w.-]+\.yml$/
];
const reply = (statusCode, obj) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') return reply(405, { message: 'Metodo non consentito.' });

  // Netlify verifica il token dell'utente Identity e lo mette in clientContext.user
  const user = context.clientContext && context.clientContext.user;
  if (!user) return reply(401, { message: 'Accesso richiesto: effettua il login.' });

  // Facoltativo: se imposti ADMIN_ROLE, entrano solo gli utenti con quel ruolo (app_metadata.roles)
  const role = process.env.ADMIN_ROLE;
  const roles = (user.app_metadata && user.app_metadata.roles) || [];
  if (role && !roles.includes(role)) return reply(403, { message: `Il tuo utente non ha il ruolo "${role}".` });

  const { GITHUB_TOKEN, GITHUB_REPO } = process.env;
  const branch = process.env.GITHUB_BRANCH || 'master';
  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    return reply(500, { message: 'Su Netlify mancano le variabili GITHUB_TOKEN o GITHUB_REPO.' });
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
      message: String((body && body.message) || 'Admin') + ` (${user.email || 'utente'})`,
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
