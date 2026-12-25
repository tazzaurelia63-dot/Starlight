# Starlight · Christmas Tree

**v6.1.3 — Starlight Without Borders** · Carbon × Silicon

[Live demo](https://palm-finch-mulberry.pagey.site/) · [中文文档](README.md) · [Changelog](CHANGELOG.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

![A particle Christmas tree on a frozen lake](dist/cover.jpg)

An interactive, browser-based Christmas experience, with three particle scenes (tree, stars, memories), auroras and lake reflections, optional local hand tracking and music, personal photo memories and greetings, offline export and opt-in encrypted sharing.

## Run locally

Node.js 22.13+ and Python 3:

```sh
node release.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory release
```

Open http://127.0.0.1:8080/. The checked-in dist files are the preserved release assets. To develop:

```sh
npm ci
npm run build
npm test
```

Archive the existing release directory before running `npm run release` again. Deploy only the generated release directory to an HTTPS site; keep its relative paths intact. Check camera permissions and the third-party sharing services on any new origin before public deployment.

## Privacy

Photos and drafts are stored locally by default. Explicitly selected card contents are encrypted in the browser before upload to the chosen third-party paste service. Full encrypted-card links contain the decryption key: keep them private. Service availability and retention are not guaranteed. No private user card, photo or credential should be committed. See the Chinese guide for sharing and offline details.

## License

Original project code: Apache-2.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE).
Third-party fonts, model weights, bundled runtime files, musical source material and visual assets retain their relevant terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

May every year bring you light.
