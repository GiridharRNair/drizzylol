# Privacy

This is a plain-language summary of what data 6ix leaks collects. The [Privacy Policy](https://drizzy.lol/privacy) on the site is the official version. If the two ever disagree, the policy on the site applies.

## In short

- No accounts, sign-ups, comments, payments, or ads
- No cookies set by the site's code
- Playlists you make are saved only in your browser
- No personal information sold or rented
- Visit statistics are collected in aggregate, not tied to a name or account

## What is collected

| Data                                                                       | Collected by                | Why                                                |
| -------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------- |
| Pages viewed, referrer, browser, OS, device type, country, page load speed | Cloudflare Web Analytics    | Understand how the site is used and make it faster |
| IP address, user agent, requested URL, and time of each request            | GitHub Pages and Cloudflare | Deliver the site and prevent abuse                 |
| Emails sent to hello@drizzy.lol                                            | Cloudflare Email Routing    | Reply to messages and handle requests              |
| Answers to the feedback form                                               | Google Forms                | Act on feedback                                    |
| Messages and username on the drizzylol Discord server                      | Discord                     | Act on feedback                                    |

The site's font is bundled with the site at build time, so loading a page does not contact Google.

## What the code does

You can check these claims in this repository:

- The site is a static export with no server, database, or login.
- The code does not use cookies or `sessionStorage`. Settings like grid or list view reset when you reload the page.
- The code uses `localStorage` only for playlists: each one's name, a random ID, and the IDs of its songs. Nothing is saved until you make a playlist. Names and songs never leave your browser. The random ID is in the address of the playlist's page, so it can appear in the request logs above.
- Songs and covers load directly from `media.drizzy.lol`.
- Analytics are added by Cloudflare when the site is served, not by code in this repository.

## Keeping and deleting data

- **Playlists** stay in your browser until you delete them or clear the site's data. Some browsers, such as Safari, may delete them if you don't visit for a while. 6ix leaks has no copy and cannot restore them.
- **Analytics and request logs** are kept by Cloudflare and GitHub under their own policies. 6ix leaks cannot delete them.
- **Emails** are kept as long as needed to handle the request and are deleted on request. Takedown requests are kept as a record.
- **Discord messages** stay on the server until they are deleted. You can delete your own at any time.
- **Feedback form responses** are anonymous, so one can only be deleted if you can point out which response is yours.

To ask for your data to be deleted, email [hello@drizzy.lol](mailto:hello@drizzy.lol).

## Contributing to this repository

If you open an issue, comment, or send a pull request on GitHub, your GitHub username and anything you post are public, and your commits include the name and email set in your Git config. GitHub's [privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) covers this. To keep your email private, see GitHub's guide to [setting your commit email address](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address).

## Children

The site is meant for people who are at least 13 years old and does not knowingly collect personal information from children under 13.

## Contact

Questions about privacy can be sent to [hello@drizzy.lol](mailto:hello@drizzy.lol).
