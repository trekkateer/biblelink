# Tab to Verse

An [Obsidian](https://obsidian.md) plugin that turns Bible references into links as you type.

Type a reference such as `John 3:16`, and a preview of the link appears after your cursor. Press **Tab** to insert it:

```markdown
[John 3:16](https://bible.com/bible/111/JHN.3.16)
```

To ignore the suggestion, just keep typing.

## Supported references


| Type               | Example         |
| -------------------- | ----------------- |
| Chapter            | `John 3`        |
| Chapter range      | `John 3-4`      |
| Verse              | `John 3:16`     |
| Verse range        | `John 3:16-18`  |
| With a translation | `John 3:16 KJV` |

You can write a book as its full name (`Genesis`), a common abbreviation (`Gen` or `Gen.`), or its three-character USFM code (`GEN`). Book names and translations are case-sensitive.

### Translations

Add one of these after a reference to use it instead of your default:

AMP, ASV, BSB, CEB, CEV, CSB, ESV, GNT, HCSB, KJV, LEB, LSB, MSG, NABRE, NASB, NET, NIRV, NIV, NKJV, NLT, NRSV, RSV, WEB

Not every site offers every translation. On YouVersion, `NRSV` opens the NRSV Updated Edition.

## Settings

Go to **Settings → Community plugins → Tab to Verse** to change these:

- **Default provider**: the site your links open. Choose YouVersion (the default), Bible Gateway, Blue Letter Bible, or Logos (Biblia.com).
- **Default translation**: the translation used when a reference doesn't include one. Enter an abbreviation from the list above, in capitals. The default is `NIV`.

Changing a setting only affects new links.

## Known limitations

- YouVersion and Blue Letter Bible can't show a range of chapters, so `John 3-4` opens John 3.
- Ranges that cross chapters, such as `John 3:16-4:2`, aren't supported.
- Write numbered books with a digit and a space, as in `1 John 4:8`.
- The plugin doesn't check that a chapter or verse exists.
- Only works on desktop.
- Only English book names are supported.

## Privacy

Tab to Verse works offline. It makes no network requests and collects no data. The links it creates point to third-party websites, which open only when you select a link.

## Manual installation

Tab to Verse requires Obsidian 1.13.0 or later.

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/trekkateer/tab-to-verse/releases/latest).
2. Put them in a folder named `tab-to-verse` inside your vault's `.obsidian/plugins/` folder.
3. Reload Obsidian, then enable **Tab to Verse** in **Settings → Community plugins**.

## Development

You need [Node.js](https://nodejs.org) 20 or later.

```bash
npm install     # Install dependencies
npm run dev     # Rebuild when files change
npm run build   # Type-check and build for release
npm run lint    # Check code style
```

Books, translations, and sites are defined in `src/books.json`, `src/versions.json`, and `src/settings.ts`.

Found a bug or have an idea? [Open an issue](https://github.com/trekkateer/tab-to-verse/issues).

## License

See [LICENSE](LICENSE).
