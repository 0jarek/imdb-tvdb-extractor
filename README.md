<img src="icons/icon128.png" width="72" alt="" align="right">

# Media Folder Namer

[Chrome Web Store](https://chromewebstore.google.com/detail/afcbleongodmpkfocienbeifmiakhkgj) · [English version](README.en.md) · [Historia zmian](CHANGELOG.md)

Wtyczka do Chrome, Brave i innych przeglądarek opartych na Chromium. Ze strony filmu lub serialu na IMDb, TheTVDB albo TMDB tworzy nazwę folderu lub pliku z tytułem oryginalnym, rokiem i identyfikatorami, które odczytuje [Jellyfin](https://jellyfin.org/docs/general/server/media/movies/). Format nazwy można zmienić w ustawieniach.

<img src="docs/card-pl.png" width="410" alt="Karta z nazwą serialu Lost, wyborem identyfikatorów i przyciskiem Kopiuj">

## Przykład

| Strona | Wynik |
|---|---|
| IMDb | `The Matrix (1999) [imdbid-tt0133093]` |
| TheTVDB | `Lost (2004) [tvdbid-73739] [imdbid-tt0411008] [tmdbid-4607]` |
| TMDB | `The Matrix (1999) [tmdbid-603] [imdbid-tt0133093]` |

## Instalacja

Najprościej zainstalować wtyczkę z [Chrome Web Store](https://chromewebstore.google.com/detail/afcbleongodmpkfocienbeifmiakhkgj). Działa to także w Brave, Edge i innych przeglądarkach opartych na Chromium. Wtyczka aktualizuje się wtedy sama.

Instalacja ręczna:

1. Pobierz plik ZIP z [najnowszego wydania](../../releases/latest) i rozpakuj go.
2. Otwórz `chrome://extensions` (w Brave: `brave://extensions`).
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż rozpakowany folder.

## Użycie

1. Otwórz stronę filmu lub serialu na imdb.com, thetvdb.com albo themoviedb.org.
2. Kliknij ikonę wtyczki. W prawym górnym rogu pojawi się karta z nazwą, a nazwa od razu trafi do schowka. Jeśli nazwy nie da się utworzyć, karta poda powód.
3. W razie potrzeby odznacz niepotrzebne identyfikatory (wtyczka zapamięta wybór) albo popraw nazwę ręcznie. Po ręcznej zmianie kliknij **Kopiuj** lub naciśnij Enter.
4. Karta zamyka się sama po 5 sekundach, a pasek na dole pokazuje, ile czasu zostało. Kliknięcie karty zatrzymuje odliczanie i karta zostaje otwarta. Zawsze można ją zamknąć przyciskiem **✕**, klawiszem Esc albo ponownym kliknięciem ikony.

W Jellyfin nadaj tę nazwę folderowi filmu lub serialu. Plik filmu może nazywać się tak samo, z dodanym rozszerzeniem.

## Ustawienia

Otwiera je przycisk **⚙** na karcie. Zmiany zapisują się same, a podgląd pokazuje wynik.

- **Szablon:** gotowy format z tabeli poniżej.
- **Maska:** układ nazwy. Znaki poza polami trafiają do nazwy dokładnie tak, jak są wpisane.
- **Litery** i **odstępy w tytule:** zmiana odstępów poprawia też maskę.
- **Karta:** automatyczne zamykanie po wybranej liczbie sekund (od 1 do 3600, domyślnie 5) albo wyłączone.
- **Język:** polski albo angielski, domyślnie według przeglądarki.

| Szablon | Wynik |
|---|---|
| Dokumentacja Jellyfin (domyślny) | `The Matrix (1999) [imdbid-tt0133093]` |
| Małe litery z kropkami | `the.matrix.(1999).[imdbid-tt0133093]` |
| Podkreślniki | `The_Matrix_(1999)_[imdbid-tt0133093]` |
| Tylko tytuł i rok | `The Matrix (1999)` |

### Pola maski

| Pole | Znaczenie | Przykład |
|---|---|---|
| `{title}` | tytuł oryginalny | `The Matrix` |
| `{year}` | rok | `1999` |
| `{ids}` | wszystkie identyfikatory zaznaczone na karcie | `[tmdbid-603] [imdbid-tt0133093]` |
| `{imdb}`, `{tvdb}`, `{tmdb}` | sam identyfikator z danego serwisu | `tt0133093` |

Jeśli strona nie podaje wartości, pole znika razem z nawiasem, w którym stoi. Na przykład `{title} [imdbid-{imdb}]` bez identyfikatora IMDb daje sam tytuł.

<details>
<summary>Zrzut ekranu ustawień</summary>

<img src="docs/settings-pl.png" width="700" alt="Strona ustawień: szablon, maska, podgląd, słownik pól, zamykanie karty i język">

</details>

## Jak działa

- Kliknięcie ikony uruchamia `content.js` w bieżącej karcie (`background.js`). Nazwę z maski składa `format.js`, a teksty w obu językach są w `i18n.js`.
- Tytuł jest zawsze oryginalny. IMDb zapisuje go alfabetem łacińskim, a TheTVDB i TMDB w piśmie oryginału, np. japońskim.
- **IMDb** daje identyfikator IMDb, **TheTVDB** identyfikator TVDB, a **TMDB** identyfikator TMDB. Identyfikatory pozostałych serwisów są dodawane, jeśli strona je podaje.
- Znaki niedozwolone w nazwach plików są usuwane lub zamieniane na myślnik, np. `Face/Off` na `Face-Off`.
- Jeśli strona nie podaje roku, nazwa powstaje bez niego.
- Jeśli strona podaje tylko jeden identyfikator, jest on zawsze dodawany do nazwy.

## Prywatność i uprawnienia

Wtyczka działa lokalnie i niczego nie wysyła. Zapisuje tylko format nazwy, wybór identyfikatorów, czas zamykania karty i język. Szczegóły: [polityka prywatności](PRIVACY.md).

- `activeTab` i `scripting`: odczyt bieżącej karty, dopiero po kliknięciu ikony.
- `storage`: zapis ustawień.

## Licencja

[MIT](LICENSE)
