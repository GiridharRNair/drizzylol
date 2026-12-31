<p align="center">
    <a href="https://drizzy.lol">
        <img src=".github/og.png" alt="6ix leaks: a grid of song covers from the catalog" width="800">
    </a>
</p>

# 6ix leaks

The source code for [drizzy.lol](https://drizzy.lol), an unofficial, fan-made catalog of unreleased music by Drake.

Join the [Discord server](https://discord.gg/vQDEu3XY4a) to discuss the catalog, request songs, and report errors.

6ix leaks is non-commercial and is not affiliated with, endorsed by, or connected to Drake, OVO Sound, Republic Records, Universal Music Group, or any other artist, label, or company whose music appears on the site. It makes no money: there are no ads, donations, sponsorships, paid features, or affiliate links.

## Features

- Browse songs by era, from _Room for Improvement_ to _Iceman_
- Search by title, artist, version, or era, with room for small typos
- Switch between grid and list views
- Stream songs in the browser or download them
- No accounts, sign-ups, or tracking cookies

## Takedown requests

Artists and rights holders can have songs removed by emailing [hello@drizzy.lol](mailto:hello@drizzy.lol). No formal notice is needed. See the [Takedown Policy](https://drizzy.lol/takedown) for details.

Please don't use GitHub issues for takedown requests. Email is faster and keeps the request private.

## How it works

The site is a [Next.js](https://nextjs.org) app built as a static export and deployed to GitHub Pages on every push to `main`. There is no server or database: every page is plain HTML, CSS, and JavaScript.

At build time, the site reads the track list from `media.drizzy.lol/tracks.json`. Audio files and song covers are served from `media.drizzy.lol` and are not part of this repository.

```
app/            Pages, including the home page, era pages, and legal pages
components/     UI components (player, song list, sidebar, search)
lib/            Data loading, search, and image helpers
models/         TypeScript types for tracks and eras
public/eras/    Optimized era artwork and social preview images
tests/unit/     Unit tests for search and catalog logic, using a made-up catalog
tests/browser/  Browser tests for the player, search, and views
```

## Development

You need [Node.js](https://nodejs.org) 24 and an internet connection, since the track list is fetched from `media.drizzy.lol`.

```bash
npm install
npm run dev         # start the dev server at http://localhost:3000
npm run check       # typecheck, lint, and check formatting
npm run test:unit   # run the unit tests
npm run test:browser # run the browser tests in a headless browser
npm run build       # write the static site to out/
npm start           # serve out/ locally
```

## Contributing

Bug fixes and improvements are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Song requests and catalog corrections go through the [feedback form](https://forms.gle/TqaczRTp5HZaLjYE8) or the [Discord server](https://discord.gg/vQDEu3XY4a), not GitHub.

To report a security issue, follow [SECURITY.md](SECURITY.md). To learn what data the site collects, see [PRIVACY.md](PRIVACY.md).

## License

The source code is licensed under the [MIT License](LICENSE).

This license covers the source code only. It does not cover the images in
this repository, including but not limited to the files in `public/eras/`,
`.github/og.png`, `app/icon.png`, `app/opengraph-image.gif`, and
`app/twitter-image.png`. These images are not licensed under the MIT License,
and no permission is granted to use, copy, modify, or distribute them. Any
artwork they contain belongs to its respective owners.
