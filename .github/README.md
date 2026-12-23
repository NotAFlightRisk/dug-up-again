<h1 align="center">Dug Up Again</h1>
<p align="center">
<i>Who keeps digging up your street, for every street in England</i>
<br />
<b>🌐 <a href="https://dugup.peng.ly/">dugup.peng.ly</a></b><br />
</p>

<details>
  <summary>Contents</summary>

- [About](#about)
- [What it counts](#what-it-counts)
- [How the data gets here](#how-the-data-gets-here)
- [Deployment](#deployment)
- [Development](#development)
- [Credits](#credits)

</details>

## About

Anyone who wants to dig up a road in England has to get a permit through Street Manager. The Department for Transport publishes them all, but as millions of loose records. This adds them up by street, so you can look up yours to see who's dug it up since July 2020, how long each one took, and whether that's normal for a street its size.

There's also a page for every council and company, [league tables](https://dugup.peng.ly/tables) you can download as CSV, and a picture of each street to save and send to whoever needs to see it.

It can't tell you what's coming up next, and it only covers England, since Scotland and Wales have systems of their own.

---

## What it counts

The [about page](https://dugup.peng.ly/about) has the long version, but in short:

- A work is one job by one utility company on one street, once it's finished. It counts once, however many permits and follow-up visits it needed
- The council's own roadworks are shown in grey, and aren't in the counts
- "Back again" is a work that started within 30 m and 30 days of where a different company had finished
- "Longer than first permitted" is a work that took more days than its first permit allowed. Emergency and urgent works aren't judged, as they start before there's a permit
- Works that started during a no-dig restriction (a Section 58) are only counted by council and year. Councils can consent to those and don't publish it, so nothing here can say that a company broke one

Spotted something wrong? Email [hey@peng.ly](mailto:hey@peng.ly) with a link to the page.

---

## How the data gets here

The [🕳️ Data](./workflows/data.yml) workflow runs on the 7th of each month:

1. It streams every new or republished month from Street Manager, and keeps what it needs as Parquet in a private R2 bucket
2. DuckDB counts everything, with street shapes from OS Open USRN and postcodes from Code-Point Open
3. Each street's page and picture goes to a public R2 bucket, but only if something on it has changed
4. The rest of the site is built from the new numbers and deployed

The Python for the first two is in [`pipeline/`](../pipeline), and you can run it without a Cloudflare account. The whole archive is about 75 GB of downloads, so this only does one year:

```bash
uv run --project pipeline dug fetch --year 2026
uv run --project pipeline dug build --year 2026
```

There are three files to edit by hand. New company codes turn up in the run's summary, and go in [`companies.yml`](../pipeline/dug/companies.yml). Councils with an odd name or code go in [`councils.yml`](../pipeline/dug/councils.yml). And [`suppress.yml`](../pipeline/dug/suppress.yml) hides a flag that somebody's disputed.

---

## Deployment

It's all static, so there's no server or Worker code to pay for. The site is Workers static assets, and the street pages, pictures and data come straight out of R2 on the same domain. To run your own on Cloudflare:

1. Make two R2 buckets, and give the public one your domain
2. Add Worker routes with no Worker for `/street/*`, `/card/*` and `/data/*`, so that those go to the bucket
3. Add a URL rewrite rule from `/street/<number>/<name>` to `/street/<number>`, and a cache rule for the three paths above
4. Swap in your own names in `wrangler.jsonc`, `src/lib/site.ts`, `scripts/publish.ts` and `data.yml`
5. Set `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_ZONE_ID` as repo secrets, then run the 🕳️ Data workflow

The first run writes about 800,000 files, and the free tier has a million writes a month. Changing `EDITION` in [`render.ts`](../src/street/render.ts) writes them all again, so don't do that twice in a month.

Each [release](https://github.com/NotAFlightRisk/dug-up-again/releases) has the built site as `site.zip`. The street pages and the data for the search aren't in it, as they come to 4 GB.

---

## Development

You'll need [Node](https://nodejs.org/) 22.18+ and [Git](https://git-scm.com/), plus [uv](https://docs.astral.sh/uv/) for the pipeline.

```bash
git clone git@github.com:NotAFlightRisk/dug-up-again.git
cd dug-up-again
npm install
npm run dev
```

The dev server's on [localhost:5173](http://localhost:5173), and uses the live site's data, so there's nothing to download.

Tests are `npm test` and `uv run --project pipeline pytest pipeline`, types are `npm run check`, and `npm run format` tidies up.

---

## Credits

##### Contributors

[![contributors badge](https://readme-contribs.as93.net/contributors/NotAFlightRisk/dug-up-again?shape=squircle)](https://github.com/NotAFlightRisk/dug-up-again/graphs/contributors)

Permits are from the DfT's [Street Manager](https://www.gov.uk/guidance/find-and-use-roadworks-data) and contain public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Neither the DfT nor any council runs or endorses this. Streets and postcodes are from [OS OpenData](https://osdatahub.os.uk/downloads/open). Contains OS data © Crown copyright and database right 2026, Royal Mail data © Royal Mail copyright and database right 2026, and National Statistics data © Crown copyright and database right 2026.

---

<!-- License + Copyright -->
<p  align="center">
  <a href="https://github.com/NotAFlightRisk"><img width="64" src="https://pixelflare.cc/iain/gif/penguin-dance.gif" /></a><br>
  <sup>
    <i>Licensed under <a href="../LICENSE">MIT</a>, © <a href="https://peng.ly">NotAFlightRisk</a> 2026</i>
  </sup>
</p>

<!--
oooh, hello there! hope you're having a nice day :)
   |\__      |\___
 (:> __)X  (:o ___(
   |/        |/
-->
