(function () {
  const PANEL_ID = "json-ld-sidebar";

  // Komunikat dla użytkownika, w odróżnieniu od nieoczekiwanego błędu w kodzie.
  class UserMessage extends Error {}

  function normalizeName(name) {
    return (name || "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/['’‘`"“”„?*<>\u0000-\u001f\u007f]/g, (c) => (/\s/.test(c) ? " " : ""))
      .replace(/[-‐‑–—]/g, "")
      .replace(/[:/\\|…\s]+/g, ".")
      .replace(/\.{2,}/g, ".")
      .replace(/^\.|\.$/g, "");
  }

  function buildName(title, year, ids) {
    // TheTVDB dopisuje czasem rok do tytułu, np. "Doctor Who (2005)".
    const clean = (title || "").trim();
    const suffix = `(${year})`;
    const name = normalizeName(
      year && clean.endsWith(suffix) ? clean.slice(0, -suffix.length) : clean
    );
    if (!name) throw new UserMessage("Nie znaleziono tytułu na tej stronie.");

    const parts = [name];
    if (year) parts.push(`(${year})`);
    for (const [key, id] of ids) if (id) parts.push(`[${key}-${id}]`);
    return parts.join(".");
  }

  function fromImdb() {
    const urlId = location.pathname.match(/\/title\/(tt\d+)/)?.[1];
    if (!urlId) throw new UserMessage("Otwórz stronę filmu lub serialu na IMDb.");

    for (const script of document.querySelectorAll('script[type="application/json"]')) {
      let props;
      try {
        props = JSON.parse(script.textContent)?.props?.pageProps;
      } catch {
        continue;
      }
      // Dane innego tytułu niż w adresie są nieaktualne, więc je pomijamy.
      if (props?.tconst !== urlId || !props.aboveTheFoldData) continue;

      const data = props.aboveTheFoldData;
      const title = data.originalTitleText?.text || data.titleText?.text;
      return buildName(title, data.releaseYear?.year, [["imdbid", urlId]]);
    }
    throw new UserMessage("Brak danych o tytule. Otwórz główną stronę tytułu i odśwież ją.");
  }

  function fromTvdb() {
    const info = document.querySelector("#series_basic_info");
    const row = (pattern) =>
      [...(info?.querySelectorAll("li") || [])].find((li) =>
        pattern.test(li.querySelector("strong")?.textContent.trim() || "")
      );

    const tvdbId = row(/^TheTVDB\.com (Series|Movie) ID$/i)
      ?.querySelector("span")?.textContent.trim();
    if (!/^\d+$/.test(tvdbId || "")) {
      throw new UserMessage("Otwórz główną stronę filmu lub serialu na TheTVDB.");
    }

    const title =
      document
        .querySelector('#translations .change_translation_text[data-language="eng"]')
        ?.getAttribute("data-title") ||
      document.querySelector("#series_title")?.textContent;

    // Film ma osobną datę dla każdego kraju: liczy się najwcześniejsza.
    const years = row(/^(First Aired|Released)$/i)?.textContent.match(/\b(18|19|20)\d{2}\b/g);
    const year = years ? Math.min(...years.map(Number)) : null;

    const linkId = (pattern) => {
      for (const a of info.querySelectorAll("a")) {
        const match = a.href.match(pattern);
        if (match) return match[1];
      }
      return null;
    };

    return buildName(title, year, [
      ["tvdbid", tvdbId],
      ["imdbid", linkId(/imdb\.com\/title\/(tt\d+)/i)],
      ["tmdbid", linkId(/themoviedb\.org\/(?:tv|movie)\/(\d+)/i)]
    ]);
  }

  function extract() {
    const onSite = (domain) =>
      location.hostname === domain || location.hostname.endsWith("." + domain);
    if (onSite("imdb.com")) return fromImdb();
    if (onSite("thetvdb.com")) return fromTvdb();
    throw new UserMessage("Wtyczka działa na stronach imdb.com i thetvdb.com.");
  }

  function showPanel(text, isResult) {
    document.getElementById(PANEL_ID)?.remove();

    const host = document.createElement("div");
    host.id = PANEL_ID;
    // Shadow DOM oddziela wygląd panelu od stylów strony.
    const root = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      .panel { position: fixed; top: 0; right: 0; z-index: 2147483647; box-sizing: border-box;
        width: 350px; max-width: 100vw; height: 100vh; padding: 15px; overflow-y: auto;
        background: rgba(0,0,0,.9); color: #fff; font: 14px/1.5 system-ui, sans-serif; }
      .buttons { display: flex; gap: 10px; margin-bottom: 15px; }
      button { padding: 5px 10px; font: inherit; cursor: pointer; }
      .text { overflow-wrap: anywhere; user-select: text; }
    `;

    const panel = document.createElement("div");
    panel.className = "panel";
    const buttons = document.createElement("div");
    buttons.className = "buttons";
    const output = document.createElement("div");
    output.className = "text";
    output.textContent = text;

    const close = document.createElement("button");
    close.textContent = "✕";
    close.title = "Zamknij";
    close.onclick = () => host.remove();
    buttons.append(close);

    if (isResult) {
      const label = "Kopiuj do schowka";
      const copy = document.createElement("button");
      copy.textContent = label;
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = "Skopiowano ✓";
        } catch {
          copy.textContent = "Nie udało się skopiować";
        }
        setTimeout(() => (copy.textContent = label), 2000);
      };
      buttons.append(copy);
    }

    panel.append(buttons, output);
    root.append(style, panel);
    document.documentElement.append(host);
  }

  try {
    showPanel(extract(), true);
  } catch (e) {
    if (!(e instanceof UserMessage)) console.error(e);
    showPanel(e instanceof UserMessage ? e.message : "Nie udało się odczytać danych z tej strony.", false);
  }
})();
