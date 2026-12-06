# Its Pop Jones: sito Jekyll

Sito statico Jekyll, pubblicato da Netlify a ogni modifica del repository.
Ha una pagina di amministrazione tutta sua (niente Decap): `/admin/`.

## Pagina admin (`/admin/`)
Dal browser, accedendo con un utente **Netlify Identity**, puoi scrivere e modificare articoli, classifiche,
quiz, sondaggio, FAQ, firme, commenti, About e impostazioni. Ogni "Salva" fa un commit sul repository GitHub
(con l'email di chi l'ha fatto nel messaggio) e Netlify ripubblica il sito in 1-2 minuti. Non usa Decap: è una
pagina (`admin/`) più una funzione Netlify (`netlify/functions/admin.js`) che tiene il token GitHub lontano dal browser
e fa entrare solo gli utenti Identity autenticati.

Configurazione, una volta sola, su Netlify:

1. **Project configuration → Identity → Enable Identity.** In *Registration preferences* scegli **Invite only**
   (altrimenti chiunque potrebbe registrarsi e modificare il sito). Non serve attivare Git Gateway.
2. **Identity → Invite users**: invita le email di chi deve poter modificare. L'email di invito apre il sito:
   il link porta in automatico su `/admin/` dove si sceglie la password.
3. **Site configuration → Environment variables:**

| Variabile | Valore |
|---|---|
| `GITHUB_TOKEN` | token GitHub *fine-grained*, solo su questo repository, permesso Contents: Read and write |
| `GITHUB_REPO` | `utente/nome-repository` |
| `GITHUB_BRANCH` | (facoltativa) ramo da modificare; se manca usa `master` |
| `ADMIN_ROLE` | (facoltativa) es. `admin`: se la imposti entrano solo gli utenti con quel ruolo (assegnabile da Identity → utente → Roles) |

Per creare il token: GitHub → Settings → Developer settings → Personal access tokens →
Fine-grained tokens → Generate new token. Dopo aver salvato le variabili, rifai il deploy.

L'admin funziona solo sul sito pubblicato su Netlify, non con `jekyll serve` in locale.
In alternativa puoi sempre chiedere modifiche a Claude caricando lo zip del sito.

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
| Pagina admin e sua funzione server | `admin/` e `netlify/functions/admin.js` |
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
