<img src="icons/icon128.png" width="72" alt="" align="right">

# Media Folder Namer

[Chrome Web Store](https://chromewebstore.google.com/detail/afcbleongodmpkfocienbeifmiakhkgj) · [Polska wersja](README.md) · [Changelog](CHANGELOG.md)

An extension for Chrome, Brave and other Chromium-based browsers. From a movie or TV show page on IMDb, TheTVDB or TMDB it creates a folder or file name with the original title, the year and the identifiers that [Jellyfin](https://jellyfin.org/docs/general/server/media/movies/) reads. The name format can be changed in the settings.

<img src="docs/card-en.png" width="410" alt="Card with the name of the show Lost, identifier choice and the Copy button">

## Example

| Page | Result |
|---|---|
| IMDb | `The Matrix (1999) [imdbid-tt0133093]` |
| TheTVDB | `Lost (2004) [tvdbid-73739] [imdbid-tt0411008] [tmdbid-4607]` |
| TMDB | `The Matrix (1999) [tmdbid-603] [imdbid-tt0133093]` |

## Installation

The easiest way is to install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/afcbleongodmpkfocienbeifmiakhkgj). This also works in Brave, Edge and other Chromium-based browsers, and the extension then updates itself.

Manual installation:

1. Download the ZIP file from the [latest release](../../releases/latest) and unpack it.
2. Open `chrome://extensions` (in Brave: `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the unpacked folder.

## Usage

1. Open a movie or TV show page on imdb.com, thetvdb.com or themoviedb.org.
2. Click the extension icon. A card with the name appears in the top right corner and the name is copied to the clipboard. If the name cannot be created, the card says why.
3. If needed, clear the identifiers you do not want (the choice is remembered) or edit the name. After editing, click **Copy** or press Enter.
4. The card closes by itself after 5 seconds, and a bar at the bottom shows the time left. Clicking the card stops the countdown and the card stays open. You can always close it with **✕**, the Esc key or another click on the icon.

In Jellyfin, give this name to the movie or show folder. The movie file can have the same name plus its extension.

## Settings

Open them with the **⚙** button on the card. Changes are saved automatically and the preview shows the result.

- **Template:** a ready-made format from the table below.
- **Mask:** the layout of the name. Characters outside the fields go into the name exactly as typed.
- **Letters** and **spaces in the title:** changing the spaces also updates the mask.
- **Card:** close automatically after a chosen number of seconds (1 to 3600, 5 by default), or never.
- **Language:** Polish or English, by default the same as the browser.

| Template | Result |
|---|---|
| Jellyfin documentation (default) | `The Matrix (1999) [imdbid-tt0133093]` |
| Lowercase with dots | `the.matrix.(1999).[imdbid-tt0133093]` |
| Underscores | `The_Matrix_(1999)_[imdbid-tt0133093]` |
| Title and year only | `The Matrix (1999)` |

### Mask fields

| Field | Meaning | Example |
|---|---|---|
| `{title}` | original title | `The Matrix` |
| `{year}` | year | `1999` |
| `{ids}` | all identifiers selected on the card | `[tmdbid-603] [imdbid-tt0133093]` |
| `{imdb}`, `{tvdb}`, `{tmdb}` | the identifier from one service only | `tt0133093` |

If the page does not provide a value, the field disappears together with the brackets around it. For example, `{title} [imdbid-{imdb}]` without an IMDb identifier gives just the title.

<details>
<summary>Settings screenshot</summary>

<img src="docs/settings-en.png" width="700" alt="Settings page: template, mask, preview, field dictionary, card closing and language">

</details>

## How it works

- Clicking the icon runs `content.js` in the current tab (`background.js`). `format.js` builds the name from the mask and `i18n.js` holds the texts in both languages.
- The title is always the original one. IMDb writes it in the Latin alphabet, TheTVDB and TMDB in the original script, for example Japanese.
- **IMDb** provides the IMDb identifier, **TheTVDB** the TVDB identifier and **TMDB** the TMDB identifier. Identifiers from the other services are added if the page provides them.
- Characters not allowed in file names are removed or replaced with a hyphen, for example `Face/Off` becomes `Face-Off`.
- If the page does not provide a year, the name is created without it.
- If the page provides only one identifier, it is always added to the name.

## Privacy and permissions

The extension works locally and sends nothing. It stores only the name format, the identifier choice, the card closing time and the language. Details: [privacy policy](PRIVACY.md).

- `activeTab` and `scripting`: reading the current tab, only after you click the icon.
- `storage`: saving the settings.

## License

[MIT](LICENSE)
