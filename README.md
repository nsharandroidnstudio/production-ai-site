# AI קל (AI Kal)

Practical Hebrew guides that show how everyday features in ChatGPT, Claude, Gemini, and Grok solve everyday problems. Created by Daniel Nahman (דניאל נחמן) and Nir Sharon (ניר שרון).

**Live site:** https://nsharandroidnstudio.github.io/production-ai-site/

This is a static HTML site on GitHub Pages. There is no build step and no custom domain in this repository. The homepage is Hebrew (`lang="he"` `dir="rtl"`). `app.js` only filters how-to cards, opens the mobile menu, and copies email addresses — the content itself is in the HTML.

## Pages

- [Homepage](https://nsharandroidnstudio.github.io/production-ai-site/) (`index.html`) — nine everyday how-tos and an overview of hidden chat features (Projects, Tasks, Skills, Artifacts, Cowork, Notebooks, Gems/GPTs, Claude Code).
- [Privacy policy](https://nsharandroidnstudio.github.io/production-ai-site/privacy.html) (`privacy.html`) — Hebrew and English on one page, including the internal kal publish app.
- [Production AI](https://nsharandroidnstudio.github.io/production-ai-site/he.html) (`he.html`) — an earlier Hebrew page that is still live, with lecture/workshop topics, case studies, and five self-hosted explainer videos.

## For crawlers and coding agents

- [llms.txt](https://nsharandroidnstudio.github.io/production-ai-site/llms.txt) — short map of the site
- [llms-full.txt](https://nsharandroidnstudio.github.io/production-ai-site/llms-full.txt) — fuller transcript of the live pages
- [sitemap.xml](https://nsharandroidnstudio.github.io/production-ai-site/sitemap.xml)
- [robots.txt](https://nsharandroidnstudio.github.io/production-ai-site/robots.txt)

GitHub Pages only honors `robots.txt` at the domain root (`https://nsharandroidnstudio.github.io/robots.txt`), which is served by the user Pages site, not this repo. To have crawlers pick up the sitemap, add a matching `Sitemap` line there.

## Local preview

Open `index.html` in a browser, or from this folder run:

```bash
python3 -m http.server 8080
```

## Brand

AI קל (AI Kal) uses one palette and type system across `index.html`, `he.html` and `privacy.html`, all driven by the tokens at the top of `styles.css`:

| Token | Hex | Use |
|---|---|---|
| ink | `#1A1D3A` | text, footer |
| primary (indigo) | `#3A5FD0` | buttons, links, tagline |
| lilac | `#B9A6FF` | brand accent, chips, mark |
| sky | `#7CB8FF` | secondary accent |
| mint | `#A8EBD2` | highlight underline |
| surface | `#F8FAFF` | page background |

Fonts: Rubik (headings, wordmark) and Heebo (body) from Google Fonts. The logo mark is `img/ai-kal-mark.svg` (also the favicon). To add analytics, put the tracking script tag where the comment in each page's `<head>` says so.
