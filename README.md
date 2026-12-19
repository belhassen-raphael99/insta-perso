# insta-perso

**Everything I liked or saved on Instagram, turned into a library I can actually search.**

Over the years I liked or saved 7,668 Instagram posts: AI and coding tips, recipes, workouts. Instagram gives you no real way to find one again. This project reads the official data export of my own account, has Claude classify and summarize every post, merges posts that say the same thing, and shows the result as a gallery of book covers.

**Live:** https://insta-perso.vercel.app (public link, kept out of search engines)

![The Galerie: a wall of book covers, one per AI topic, recipe or workout](docs/galerie.jpg)

The interface is in French, because I am its only user. The posts themselves are in French, Hebrew and English.

## What you can do in it

| Shelf | What is in it |
|---|---|
| **AI & code** | 102 topic pages. Each one takes a precise subject (for example *Understanding Claude Skills*), merges what several creators said about it into one explanation, and keeps what each source adds. 601 posts from 291 accounts. |
| **Cooking** | 193 recipes, no duplicates, sorted by occasion (Shabbat, Rosh Hashana, Passover, school snacks, every day) and then by type of dish. Each recipe keeps the creator's caption word for word, with a link to the original post. |
| **Sport** | 82 workout posts, with a shelf for abs (28) and one for gymnastic rings. |
| **All themes** | The 7,668 posts in 21 themes, filterable by the tool or technique they mention. |
| **Latest saved** | The 1,159 saved posts, newest first. |
| **Search** | Every word of every caption, summary, account, collection and tool. It ignores accents, capitals and Hebrew vowel marks. |

## How it works

```
Instagram "Export your information" (HTML)
        │
        ▼
outils/lire-export.ts ── reads likes, saved posts and collections only → donnees/posts.json
        │
        ▼
outils/classer.ts ────── Claude (Sonnet) gives each post a theme, a one-line summary, keywords
        │                 and the tool it is about → donnees/classement/sonnet.jsonl
        ▼
outils/regrouper.ts ──── merges tool names, finds topics shared by several accounts,
outils/rayons.ts         writes one explanation per topic, checks it against the captions;
        │                 builds the recipe and sport shelves → donnees/regroupement/*.json
        ▼
galerie/ ─────────────── the gallery: a local server on the Mac, or the same answers on Vercel
```

### New posts arrive by themselves

Instagram can send a scheduled copy of the official export to Google Drive. On the Mac, `outils/arrivee.ts` runs every hour (a `launchd` agent) and does this:

1. It looks for an export it has not read yet, in Google Drive or in Downloads. It only opens files whose path mentions Instagram, Meta or Facebook.
2. It adds the new posts to `donnees/posts.json`. It never adds a duplicate, and it never removes a post. Reading the same export twice changes nothing.
3. It runs the steps above **only for the new posts**: classification, recipe and sport shelves, and the AI topics they touch. A touched topic is explained again, then checked again against the captions. Then it updates the AI watch (below) with the new AI posts only.
4. It deploys again, but only if something changed (`outils/en-ligne.ts --si-change`), and it sends a macOS notification.

When there is nothing new, it stops right away. It makes no Claude call and deploys nothing. If a step fails, it tries again the next hour. After three failures in a row it stops and sends a notification. In that case the new posts are still deployed, without a theme yet. If only the AI watch failed, the new posts are already sorted and online; only the watch is behind.

- **Classification.** Claude runs through the Claude Code CLI with every tool, connector and setting switched off, in an empty folder (`outils/claude.ts`). Captions are written by strangers, so they are treated as data, never as instructions. It handles 40 posts per call, 3 calls at a time, and can resume after an interruption. On a 200-post test, Sonnet matched the reference theme 179 times out of 200, against 165 for Haiku, and it was faster.
- **Grouping.** A topic must be one precise thing seen in several accounts, never "Claude Code" as a whole. A second pass re-read every topic page against the original captions: 71 of 110 were already right, and the rest were rewritten.
- **Gallery.** It is plain HTML, CSS and JavaScript with no framework. It shows a masonry wall that loads as you scroll, and a cover slides into place when you open it (View Transitions). It works with the keyboard (`/` to search, `Esc` to go back) and down to phone width.

### AI watch

`outils/veille.ts` reads every AI and code post and pulls out the concrete things it names: a skill, a plugin, an MCP server, a tool, a model, a technique, a repository or a prompt. Posts that name nothing concrete are left out.

1. **Inventory.** It lists what is already on the Mac: Claude Code skills and plugins, Claude app connectors, MCP servers, global npm packages, Homebrew formulas and apps.
2. **One card per thing.** Different spellings of the same name are merged, so a tool cited by twelve posts gets one card with all twelve.
3. **Sorting.** Each card is sorted against the owner's work: useful or not, and already installed (or covered by an equivalent) or not.
4. **Web check.** Only useful cards that are not already installed get a web check. Is it still alive, replaced, or now built into Claude? What is the official page?
5. **State.** Each card gets one state: *to try*, *maybe*, *already have*, *outdated or not found*, or *not for me*.

The hourly agent runs these steps after each new export. Each step only handles what it has not done yet: new AI posts, new names, new cards. With nothing new, it makes no Claude call. Installing a tool never makes an existing card move to *already have* on its own: that needs a new sort.
None of these steps installs anything. Installing a tool is a separate decision, made one tool at a time, after reading its code. The cards go online with the gallery, which anyone with the link can open (it is not indexed). The full inventory of the Mac and the personal profile do not: a card only names the installed tool it matches or is close to.

### Sport coach

`outils/coach.ts` builds a home workout from the saved sport posts.

1. **Exercises.** Claude lists the exercises each caption names, with a word-for-word quote. The code throws away any exercise whose quote is not in the caption. A Hebrew post keeps its exercise names in Hebrew; the rest is written in French.
2. **Session.** Claude picks exercises by number from that list. The code takes the name and the post from the list, never from the answer. A post whose exercises are only in the video is offered whole, "to follow in the video".
3. **Checks made by the code, not by the prompt.** The session lasts 45 minutes at most, warm-up and stretching included (sum of the blocks). The main part only holds exercises from posts. A warm-up or a stretch that comes from no post is allowed, and always shown as "outside your posts". No exercise needs equipment that is not at home. A refused session is asked again with its faults; after three refusals nothing is written.

The latest session shows in the Sport shelf of the gallery, each exercise with the post it comes from.

## Rules the project follows

- **No scraping.** Instagram's `robots.txt` forbids automated collection. The only data source is the export that the account owner requests from Instagram. Nothing in this repository visits instagram.com.
- **Nothing is invented.** A post with no caption in the export gets no summary. The page says "no text in the export".
- **The official embed is display only.** It loads only when you click, and nothing is extracted from it.
- **Personal data never goes into git.** `donnees/` is ignored by git and excluded from iCloud. The live site gets its data straight from my Mac (see below), so this repository contains code only.

## Run it

You need Node.js 24 or newer (it runs TypeScript directly). There are no dependencies and no `npm install`.

```bash
npm run lire -- ~/Downloads/instagram-export.zip   # read the export → donnees/posts.json
node outils/classer.ts --modele sonnet             # classify (needs the Claude Code CLI, logged in)
node outils/regrouper.ts noms                      # then: sujets, encore, ranger, expliquer, verifier
node outils/rayons.ts recettes                     # and: sport
node outils/coach.ts seance                        # a workout from the sport posts, 45 minutes at most
npm start                                          # the gallery on http://localhost:4777
npm test                                           # 54 tests, node:test
```

On a Mac, double-clicking `Ouvrir la Galerie.command` starts the server and opens the page.

## Deploy

```bash
node outils/en-ligne.ts
```

The script builds `donnees/en-ligne/`, which holds the page, one Vercel function and a snapshot of the data, then deploys it to production with the Vercel CLI. The Vercel project is not connected to this repository on purpose: a push never deploys, because the data is not here.

The function (`galerie/fonction-vercel.js`) and the local server answer with the same code (`galerie/servir.js`). Same request, same answer.

## Security

- **Local server:** listens on 127.0.0.1 only and checks the `Host` header. It accepts `GET` and `HEAD` only and uses closed lists of files. It sends a strict Content Security Policy and nothing is cached.
- **Online:** the same Content Security Policy, plus HSTS, `nosniff` and `no-referrer`. `X-Robots-Tag: noindex` and `robots.txt` keep the site out of search engines. The raw data files and the function source cannot be downloaded.
- **Photos:** the only outside images are mood photos from Unsplash, credited on the page. They are not the photos of the posts.

## Project layout

```
galerie/    the gallery: server, data, the Vercel function, and public/ (the page)
outils/     export reader, classification, grouping, shelves, deployment, automatic arrival, AI watch, with their tests
            maquettes/: the six design mockups I chose the gallery from
docs/       scope, data map, gallery addresses
```

## Status

- Done: export reader, classification of all 7,557 captions, 102 AI topic pages, recipe and sport shelves, gallery, deployment, automatic arrival of new posts, and the AI watch, which the hourly agent keeps up to date.
- Waiting: the first real scheduled export. It has been tested with the manual export and with simulated new posts, but not yet with a file sent by Instagram.
- Next: the rings shelf is empty. None of my Instagram posts shows ring exercises, so it will be filled from my Facebook saved items once I have that export.

## Creators

Captions belong to their authors, and every post links back to its original on Instagram. If you made one of these posts and want it removed from the live gallery, open an issue.

---

Built by Raphael Belhassen with [Claude Code](https://claude.com/claude-code).
