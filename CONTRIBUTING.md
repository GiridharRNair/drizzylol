# Contributing

Thanks for helping improve 6ix leaks. This guide covers what kinds of help are welcome and how to get a change merged.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## What to contribute

**Welcome in this repository:**

- Bug fixes
- Improvements to the player, search, layout, or mobile experience
- Accessibility fixes, such as keyboard navigation, screen reader labels, and color contrast
- Performance improvements
- Fixes to typos or unclear wording in the docs

**Not handled here:**

- **Song requests, new songs, or corrections to track details** (titles, dates, artists, versions). The track list is not stored in this repository. Send these through the [feedback form](https://forms.gle/TqaczRTp5HZaLjYE8).
- **Takedown requests.** Email [hello@drizzy.lol](mailto:hello@drizzy.lol). See the [Takedown Policy](https://drizzy.lol/takedown).
- **Security issues.** Report them privately as described in [SECURITY.md](SECURITY.md), not in a public issue.
- **Links to or uploads of audio files.** Pull requests or issues that include them will be closed.

For anything larger than a small fix, such as a new feature or a redesign, open an issue first to discuss it. This saves you from building something that may not be merged.

## Setting up

You need [Node.js](https://nodejs.org) 24, npm, and an internet connection. The site fetches its track list from `media.drizzy.lol` when it runs.

1. Fork the repository and clone your fork.
2. Install dependencies:

    ```bash
    npm install
    ```

3. Start the dev server:

    ```bash
    npm run dev
    ```

4. Open [http://localhost:3000](http://localhost:3000).

## Making a change

1. Create a branch from `main` with a short, descriptive name, such as `fix-player-seek` or `search-keyboard-shortcut`.
2. Make your change. Keep each pull request focused on one thing.
3. Run the checks:

    ```bash
    npm run check   # typecheck, lint, and check formatting
    npm run build   # make sure the static export still builds
    ```

    If formatting fails, run `npm run format` to fix it.

4. Test your change in the browser, on both a desktop and a narrow mobile-sized window.
5. Commit with a clear message in the imperative mood, such as "Fix seek bar jumping on mobile".
6. Push your branch and open a pull request against `main`.

## Pull requests

In your pull request:

- Explain what changed and why.
- Link the related issue, if there is one.
- Add before and after screenshots for any visible change.

GitHub runs the checks on every pull request, plus a short browser test that finds a song, plays it, and changes pages. You don't need to run that test yourself, but if it fails and you want to try it locally:

```bash
npx playwright install chromium   # once
npm test
```

A maintainer will review it, may ask for changes, and will merge it once it is ready. Every merge to `main` deploys to [drizzy.lol](https://drizzy.lol) automatically, so changes need to work before they land.

## Code guidelines

- **Next.js version.** This project uses Next.js 16, which differs from older versions in several ways. Check the docs bundled in `node_modules/next/dist/docs/` before relying on an API you remember from earlier versions.
- **Static export.** The site is built with `output: "export"` and hosted on GitHub Pages, so there is no server at runtime. Features that need one, such as API routes, server actions, middleware, or runtime image optimization, will not work.
- **TypeScript.** Write new code in TypeScript and avoid `any`.
- **Formatting.** Prettier formats the code with 4-space indentation. Run `npm run format` before committing.
- **UI components.** Shared components in `components/ui/` come from [shadcn/ui](https://ui.shadcn.com). Prefer reusing them over writing new ones. Style with [Tailwind CSS](https://tailwindcss.com).
- **Comments.** Explain why something is done, not what the code already says.
- **Dependencies.** Avoid adding new packages unless they are clearly needed. Explain why in the pull request if you do.

## Reporting bugs

Open an issue with:

- What you expected to happen and what happened instead
- Steps to reproduce it
- Your browser, device, and operating system
- Screenshots or a screen recording, if they help

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
