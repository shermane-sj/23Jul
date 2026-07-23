# snip-cli

Zero-dependency Node CLI for the Snip backend.

## Environment

- `SNIP_API` (optional): backend base URL
- default: `http://localhost:3000`

## Commands

- `snip add <url>`: create a link and print `shortUrl`
- `snip ls`: list all links as code/hits/url
- `snip open <code>`: resolve and open redirect target in the system browser
- `snip help`: show usage
