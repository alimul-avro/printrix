<p align="center"><img src="assets/brand/printrix-mark-512.png" width="96" alt=""></p>

<h1 align="center">PRINTRIX</h1>

<p align="center"><b>Compare 3D printers by specs, price and size.</b></p>

<p align="center">
  <a href="https://printrix.github.io/"><b>Open the website</b></a> ·
  <a href="https://printrix.github.io/best/">Buying guides</a> ·
  <a href="https://printrix.github.io/printers/">All printers</a> ·
  <a href="https://printrix.github.io/methodology/">How scores work</a>
</p>

<p align="center">
  <a href="https://github.com/alimul-avro/printrix/actions/workflows/pages.yml"><img src="https://github.com/alimul-avro/printrix/actions/workflows/pages.yml/badge.svg" alt="Test and publish"></a>
</p>

PRINTRIX is a free website that helps you choose a 3D printer. It covers 199 filament and resin printers from 30 brands. For each one it shows the specs, the pros and cons, and the price in your region.

You can use it in the browser without an account. You can also run your own copy on your computer, with a database you can edit.

![Comparing three 3D printers side by side in PRINTRIX](docs/compare.png)

<!-- tour:start (made from the release notes and the tour on alimul-avro.github.io, so edit it there) -->
## Guided tour

Find the right 3D printer without reading spec sheets for a week. **[Take the interactive tour](https://alimul-avro.github.io/projects/printrix/)**

<table>
<tr>
<td width="50%" valign="top">
<a href="https://alimul-avro.github.io/projects/printrix/"><img src="https://alimul-avro.github.io/home/img/tour/printrix-1-s.webp" width="100%" alt="PRINTRIX: Start in plain English" /></a>
<p><strong>Start in plain English.</strong> The home page explains what the site does and lets you start without an account.<br />
<strong>Search the way you talk.</strong> Type something like “quiet enclosed multicolor under $600”. Smart Match turns it into filters.<br />
<strong>Narrow it down.</strong> Choose the printer type, your goal, where it will sit and how comfortable you are with setup.</p>
</td>
<td width="50%" valign="top">
<a href="https://alimul-avro.github.io/projects/printrix/"><img src="https://alimul-avro.github.io/home/img/tour/printrix-2-s.webp" width="100%" alt="PRINTRIX: See who wins each category" /></a>
<p><strong>See who wins each category.</strong> Compare up to four printers. The top row names the winner for speed, volume, noise, ease and running cost.<br />
<strong>Read the pros and cons.</strong> Each printer lists its strengths and its deal-breakers side by side.</p>
</td>
</tr>
</table>
<!-- tour:end -->

## What you can do

- **Compare up to four printers** side by side and see which one leads in each category.
- **Search in plain words**, such as "quiet enclosed multicolor under $600".
- **Take a short quiz** that suggests a printer for your goal, room and budget.
- **See prices for 16 regions.** Where there is no local store price, PRINTRIX estimates one from the US price, tax and import cost, and says so.
- **Check whether a model fits.** Drop in an STL file and see which printers can make it in one piece. The file stays on your computer.
- **Work out running costs** for a hobby printer or a small print farm.
- **Look up 110 terms** in a plain-English glossary.
- **Keep a shortlist, notes and a spool list.** On the website these stay in your own browser.

![The PRINTRIX home page](docs/home.png)

## How the scores work

| Score | What it tells you |
| --- | --- |
| Spec score | How strong the hardware is on paper. It ignores price. |
| Value score | Spec score combined with price, reliability and ease of use. |
| Fit score | How well a printer suits the goal and region you pick. |

The scores come from published specs and editorial ratings. **These printers have not been tested in a lab.** The formulas are in [`shared/scoring.ts`](shared/scoring.ts), and the website [explains each one](https://printrix.github.io/methodology/).

## Run it on your computer

You need [Node.js 22](https://nodejs.org) or newer.

```bash
git clone https://github.com/alimul-avro/printrix.git
cd printrix
npm install
npm run seed          # creates the database
npm run build:client  # builds the app
npm start             # opens on http://127.0.0.1:4000
```

On Windows you can double-click `Start-PRINTRIX.bat` instead. It also opens a temporary public link to your computer through Cloudflare, if you have [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) installed. Use `npm start` if you do not want a public link.

The version on your computer has a few extras that need a server: editing printers and prices, price updates, price history, and reviews and questions.

## Build the website

```bash
npm run build:site    # writes the site to site-dist/
npm run check:site    # checks every link, title and description
npm run preview:site  # shows it on your computer
```

Every push to `main` runs the tests. The [website repository](https://github.com/printrix/printrix.github.io) looks for new code every hour, builds it and publishes it to https://printrix.github.io/. To publish at once, open its [Publish website](https://github.com/printrix/printrix.github.io/actions/workflows/publish.yml) page and choose **Run workflow**.

The old address, `alimul-avro.github.io/printrix`, forwards to the new one.

| Folder | What is in it |
| --- | --- |
| `client/` | The app: React, TypeScript, Tailwind CSS and Vite |
| `server/` | The local server: Express and SQLite |
| `shared/` | Scoring, prices, glossary and pros and cons, used by both |
| `scripts/` | Builds the public pages, sitemap and search data |
| `data/`, `assets/` | Printer data, photos and logo |

## Data and photos

Specs and prices were collected in December 2026. Some came from makers' pages, some through [The Cold Pull](https://thecoldpull.com/), and some have no recorded source. Each printer page says which. Prices change, so check the store before you buy.

Product photos belong to the printer makers. They are here only to show which product is meant, and no licence to them is given. 41 printers have no photo because the right one was not available.

- Something is wrong? [Report a spec, price or link](https://github.com/alimul-avro/printrix/issues/new?template=data-correction.yml).
- You own a photo? [Ask for a change or removal](https://github.com/alimul-avro/printrix/issues/new?template=photo-request.yml).

PRINTRIX is not connected to any printer maker. No maker pays for a place, and the store links are not affiliate links.

## Author

Made by [Alimul Avro](https://github.com/alimul-avro).
