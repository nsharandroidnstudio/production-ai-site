# AI קל (AI Kal)

Practical Hebrew guides that show how everyday features in ChatGPT, Claude, Gemini, and Grok solve everyday problems. Created by Daniel Nahman (דניאל נחמן) and Nir Sharon (ניר שרון).

**Live site:** https://nsharandroidnstudio.github.io/production-ai-site/

This is a static HTML site on GitHub Pages. There is no build step and no custom domain in this repository. The homepage is Hebrew (`lang="he"` `dir="rtl"`). `app.js` handles the mobile menu, email copying and contact drafts — the content itself is in the HTML.

## Pages

- [Homepage](https://nsharandroidnstudio.github.io/production-ai-site/) (`index.html`) — interactive demos, the founders with their backgrounds, follow links (Facebook, YouTube, Instagram), and a contact section for organizations.
- [Privacy policy](https://nsharandroidnstudio.github.io/production-ai-site/privacy.html) (`privacy.html`) — Hebrew and English on one page, including the internal kal publish app.
- [Lectures and workshops](https://nsharandroidnstudio.github.io/production-ai-site/he.html) (`he.html`) — Talks and workshops for business and technical teams, speaker profiles and three videos. The organization page adds workshops.css and workshops.js.

When updating the [brochure](ai-kal-workshops.pdf), refresh both WebP previews in img/workshops-page-1.webp and img/workshops-page-2.webp. Check that the link on page two still covers the printed booking button.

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

AI קל (AI Kal) uses an Apple-inspired design system across `index.html`, `he.html` and `privacy.html`, driven by the tokens at the top of `styles.css`. The homepage and workshop page use Heebo and an indigo accent. Light is the default; dark follows `prefers-color-scheme`.

| Token | Light | Dark | Use |
|---|---|---|---|
| background | `#ffffff` | `#000000` | page and alternate sections |
| surface | `#f5f5f7` | `#161617` | alternate sections, cards |
| text | `#1d1d1f` | `#f5f5f7` | body and headings |
| secondary text | `#6e6e73` | `#a1a1a6` | captions, descriptions |
| accent | `#0071e3` | `#0071e3` | buttons (white text) |
| link | `#0066cc` | `#2997ff` | links and highlighted words |

Every text and background pair meets WCAG AA (4.5:1) in both modes. Fonts: the system stack (`-apple-system`, SF Pro, Segoe UI) with Heebo from Google Fonts as the Hebrew fallback. The logo is `img/ai-kal-logo-512.png` (the header mark is `img/ai-kal-mark.svg`, also the favicon). Visitor counts use Umami Cloud (cookieless); the script tag is in each page's `<head>`.
