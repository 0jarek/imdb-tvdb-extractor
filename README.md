<img src="icons/icon128.png" width="72" alt="" align="right">

# IMDB + TheTVDB extractor

Wtyczka do Chrome, Brave i innych przeglądarek opartych na Chromium. Ze strony filmu lub serialu na IMDb albo TheTVDB tworzy gotową nazwę z tytułem, rokiem i identyfikatorami, np. do nazwania folderu w bibliotece multimediów.

## Przykład

| Strona | Wynik |
|---|---|
| IMDb | `the.matrix.(1999).[imdbid-tt0133093]` |
| TheTVDB | `lost.(2004).[tvdbid-73739].[imdbid-tt0411008].[tmdbid-4607]` |

## Instalacja

1. Pobierz plik ZIP z [najnowszego wydania](../../releases/latest) i rozpakuj go.
2. Otwórz `chrome://extensions` (w Brave: `brave://extensions`).
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż rozpakowany folder.

## Użycie

1. Otwórz stronę filmu lub serialu na imdb.com albo thetvdb.com.
2. Kliknij ikonę wtyczki. Po prawej stronie pojawi się panel z nazwą albo z informacją, dlaczego nie można jej utworzyć.
3. Kliknij **Kopiuj do schowka**. Panel zamyka przycisk **✕**.

## Jak działa

- Kliknięcie ikony uruchamia `content.js` w bieżącej karcie (`background.js`).
- **IMDb:** tytuł oryginalny, rok i identyfikator są odczytywane z danych JSON zawartych w stronie.
- **TheTVDB:** angielski tytuł (a gdy go nie ma, tytuł główny), rok pierwszej emisji lub premiery i identyfikator są odczytywane z treści strony. Identyfikatory IMDb i TMDB są dodawane, jeśli strona zawiera do nich linki.
- Tytuł jest zapisywany małymi literami. Spacje, dwukropki i ukośniki są zamieniane na kropki, a apostrofy, myślniki i znaki niedozwolone w nazwach plików są usuwane.
- Jeśli strona nie podaje roku, nazwa powstaje bez niego.

Wtyczka działa lokalnie: niczego nie wysyła i nie zapisuje.
