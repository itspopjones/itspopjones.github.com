# Its Pop Jones: sito Jekyll

Sito statico Jekyll, pubblicato da Netlify a ogni modifica del repository.
Ha una pagina di amministrazione con Decap CMS: `/admin/`.

## Pagina admin (`/admin/`): Decap CMS
Si entra su `/admin/` con un utente **Netlify Identity**. Decap CMS salva ogni modifica come commit sul repository
(tramite Git Gateway) e Netlify ripubblica il sito in 1-2 minuti. La configurazione dei campi è in `admin/config.yml`.

Configurazione, una volta sola, su Netlify:
1. **Project configuration → Identity → Enable Identity.** In *Registration preferences* scegli **Invite only**.
2. **Identity → Services → Git Gateway → Enable Git Gateway.**
3. **Identity → Invite users**: invita le email di chi deve modificare. Il link dell'invito porta in automatico su `/admin/`.
4. Se il ramo del repository non è `master`, cambia `branch` in `admin/config.yml`.

Nota: Netlify ha segnato Git Gateway come "deprecated" (a differenza di Identity, che è stata confermata). Per ora funziona;
se un giorno smettesse, si passa al backend `github` di Decap con un piccolo servizio OAuth.

Nei file `_data/*.yml` che sono elenchi (classifiche, rubriche, uscite, ora, verdetti, video, firme, faq, commenti, quiz)
l'elenco sta sotto la chiave `items:`, perché Decap non gestisce elenchi alla radice del file.
I colori delle copertine (`_data/palette.yml`) non sono nell'admin: si modificano direttamente nel file.

## Dove sta cosa
| Cosa | Dove |
|---|---|
| Articoli | `_posts/AAAA-MM-GG-titolo.md` |
| Classifiche, rubriche, uscite, FAQ, quiz, sondaggio, firme, scaffale, "sto leggendo", verdetti, commenti, About, citazione, colori | `_data/*.yml` |
| Titolo, sottotitolo, evento nella barra in alto, `url`, `baseurl` | `_config.yml` |
| Struttura delle pagine | `_layouts/` e `_includes/` |
| Pagina iniziale | `index.html` |
| Pagine Libri / Film / Serie | `libri.md`, `film.md`, `serie.md` |
| Grafica | `assets/css/main.css` |
| Interazioni (menu, quiz, sondaggio, carosello) | `assets/js/main.js` |
| Pagina admin (Decap CMS) | `admin/index.html` e `admin/config.yml` |
| Build su Netlify | `netlify.toml` |

## Formato di un articolo
```
---
title: Titolo
category: Libri        # Libri, Film o Serie
author: Gabriel Jones
summary: Una o due frasi per le anteprime.
cover:                 # colori della copertina (vedi _data/palette.yml)
  - '#7a0b14'
  - '#efe3e1'
---

Testo in Markdown, paragrafi separati da una riga vuota.
```
Un articolo con data futura compare solo quando il sito viene ricostruito dopo quella data.

## In locale
```
bundle install
bundle exec jekyll serve
```
Poi apri http://localhost:4000

## Limiti noti
- Voto del sondaggio, "Mi piace" e nuovi commenti dal modulo funzionano solo nel browser del lettore:
  non c'è un server che li salvi. Per pubblicare commenti veri si aggiungono dall'admin (sezione Commenti).
- Imposta `url` in `_config.yml` (es. `https://tuosito.netlify.app`) per avere indirizzi corretti in feed e sitemap.
