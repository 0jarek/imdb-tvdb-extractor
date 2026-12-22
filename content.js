(function () {
  const PANEL_ID = "imdb-tvdb-extractor";
  const ID_LABELS = { tvdbid: "TVDB", imdbid: "IMDb", tmdbid: "TMDB" };

  const { t } = I18n;

  // Komunikat dla użytkownika (klucz tekstu), w odróżnieniu od nieoczekiwanego błędu w kodzie.
  class UserMessage extends Error {}

  // Wynik odczytu strony: tytuł do pokazania, jego wersja do nazwy i znalezione identyfikatory.
  function makeItem(rawTitle, year, ids) {
    // TheTVDB dopisuje czasem rok do tytułu, np. "Doctor Who (2005)".
    let title = (rawTitle || "").trim();
    const suffix = `(${year})`;
    if (year && title.endsWith(suffix)) title = title.slice(0, -suffix.length).trim();

    const name = NameFormat.cleanTitle(title);
    if (!name) throw new UserMessage("noTitle");
    return { title, name, year, ids: ids.filter(([, id]) => id) };
  }

  function fromImdb() {
    const urlId = location.pathname.match(/\/title\/(tt\d+)/)?.[1];
    if (!urlId) throw new UserMessage("openImdb");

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
      return makeItem(title, data.releaseYear?.year, [["imdbid", urlId]]);
    }
    throw new UserMessage("noImdbData");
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
      throw new UserMessage("openTvdb");
    }

    // Nagłówek może pokazywać tłumaczenie, więc tytuł jest brany z wersji w języku oryginału.
    const language = row(/^Original Language$/i)?.querySelector("span")?.textContent.trim();
    const code = [...document.querySelectorAll(".change_translation[data-language]")]
      .find((label) => language &&
        [label.title, label.dataset.originalTitle].includes(language))
      ?.getAttribute("data-language");
    const title =
      [...document.querySelectorAll("#translations .change_translation_text")]
        .find((text) => code && text.getAttribute("data-language") === code)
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

    return makeItem(title, year, [
      ["tvdbid", tvdbId],
      ["imdbid", linkId(/imdb\.com\/title\/(tt\d+)/i)],
      ["tmdbid", linkId(/themoviedb\.org\/(?:tv|movie)\/(\d+)/i)]
    ]);
  }

  function fromTmdb() {
    // Podstrony (obsada, sezony) nie podają identyfikatora IMDb, dlatego potrzebna jest strona główna tytułu.
    const [, kind, tmdbId] = location.pathname.match(/^\/(movie|tv)\/(\d+)[^/]*\/?$/) || [];
    if (!tmdbId) throw new UserMessage("openTmdb");

    const samePage = new RegExp(`/${kind}/${tmdbId}(?!\\d)`);
    let data = {};
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const json = JSON.parse(script.textContent);
        if (samePage.test(json?.url)) {
          data = json;
          break;
        }
      } catch {
        continue;
      }
    }

    const header = document.querySelector("section.header .title h2");
    // TMDB podaje tytuł oryginalny osobno tylko wtedy, gdy różni się od wyświetlanego.
    const original = [...(document.querySelector("section.facts p.wrap")?.childNodes || [])]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join("")
      .trim();
    const title = original || header?.querySelector("a")?.textContent || data.name;
    const year = [header?.querySelector(".release_date")?.textContent, data.datePublished]
      .map((text) => String(text || "").match(/\b(18|19|20)\d{2}\b/)?.[0])
      .find(Boolean);
    const imdbId = [].concat(data.sameAs || [])
      .map((url) => String(url).match(/imdb\.com\/title\/(tt\d+)/i)?.[1])
      .find(Boolean);

    return makeItem(title, year, [["tmdbid", tmdbId], ["imdbid", imdbId]]);
  }

  function extract() {
    const onSite = (domain) =>
      location.hostname === domain || location.hostname.endsWith("." + domain);
    if (onSite("imdb.com")) return fromImdb();
    if (onSite("thetvdb.com")) return fromTvdb();
    if (onSite("themoviedb.org")) return fromTmdb();
    throw new UserMessage("wrongSite");
  }

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  // Uproszczona ikona z icons/icon.svg. Budowana z elementów, żeby nie udostępniać stronom plików wtyczki.
  function logo() {
    const NS = "http://www.w3.org/2000/svg";
    const make = (tag, attrs, parent) => {
      const node = document.createElementNS(NS, tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      parent?.append(node);
      return node;
    };
    const svg = make("svg", { viewBox: "0 0 128 128", class: "logo", "aria-hidden": "true" });
    make("rect", { width: 128, height: 128, rx: 26, fill: "#2a1747" }, svg);
    make("path", { d: "M90 73C70 60 52 66 40 58C42 66 34 68 22 66C32 74 28 78 20 82C40 84 66 84 90 80Z", fill: "#ff8a1f" }, svg);
    const jaw = make("g", { transform: "rotate(13 100 64)" }, svg);
    for (const [d, fill] of [
      ["M84 30C92 16 106 10 120 12C112 18 106 26 104 38ZM66 30C70 18 80 10 92 9C86 16 84 24 84 34Z", "#ffd84a"],
      ["M14 50C12 38 22 33 34 36C44 38 50 34 58 29C72 21 96 25 104 40C108 48 108 56 102 62L14 54Z", "#2fbf71"],
      ["M60 41L80 35C81 44 68 49 60 41ZM14 50h88v14H14ZM18 64h10l-5 10Z", "#fff"],
      ["M20 64l10-14h12l-10 14ZM44 64l10-14h12l-10 14ZM68 64l10-14h12l-10 14Z", "#15101f"]
    ]) make("path", { d, fill }, jaw);
    make("path", { d: "M100 60L118 66L108 74L120 82L108 88L118 98L100 100Z", fill: "#1f9457" }, svg);
    make("rect", { x: 18, y: 82, width: 88, height: 34, rx: 6, fill: "#2fbf71" }, svg);
    make("rect", { x: 25, y: 89, width: 74, height: 20, rx: 3, fill: "#15101f" }, svg);
    make("path", { d: "M55 92v14l13-7z", fill: "#fff" }, svg);
    return svg;
  }

  const CSS = `
    :host { all: initial; }
    .card {
      --bg: #fff; --text: #21143a; --muted: #655a78; --line: #8d839f; --field: #f5f3f9;
      --accent: #1b7a47; --on-accent: #fff; --warn: #a64b00;
      position: fixed; top: 16px; right: 16px; z-index: 2147483647; box-sizing: border-box;
      width: 380px; max-width: calc(100vw - 32px); padding: 14px;
      background: var(--bg); color: var(--text); font: 14px/1.45 system-ui, sans-serif;
      border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.35);
    }
    @media (prefers-color-scheme: dark) {
      .card { --bg: #21143a; --text: #f3effa; --muted: #b9aecd; --line: #7d6e99; --field: #170d2a;
        --accent: #2fbf71; --on-accent: #10091d; --warn: #ffb066; }
    }
    .head { display: flex; align-items: center; gap: 8px; }
    .logo { width: 28px; height: 28px; flex: none; }
    .title { flex: 1; min-width: 0; font-weight: 600; overflow-wrap: anywhere; }
    .warn .title { color: var(--warn); }
    .message { margin-top: 10px; }
    button { font: inherit; color: inherit; cursor: pointer; border-radius: 8px; }
    .icon { flex: none; width: 30px; height: 30px; padding: 0; border: 0; background: none; }
    .icon:hover { background: var(--field); }
    textarea { display: block; box-sizing: border-box; width: 100%; margin: 12px 0 0; padding: 8px 10px;
      resize: none; overflow: hidden; overflow-wrap: anywhere; font: 13px/1.5 ui-monospace, monospace;
      color: inherit; background: var(--field); border: 1px solid var(--line); border-radius: 8px; }
    .ids { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 10px; }
    label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
    input { width: 16px; height: 16px; margin: 0; accent-color: var(--accent); }
    .foot { display: flex; align-items: center; gap: 12px; margin-top: 12px; }
    .copy { padding: 7px 18px; border: 0; font-weight: 600; background: var(--accent); color: var(--on-accent); }
    .copy:hover { filter: brightness(1.1); }
    .status { color: var(--muted); }
    .timer { margin-top: 12px; color: var(--muted); font-size: 12px; }
    .track { height: 3px; margin-bottom: 6px; overflow: hidden; background: var(--field); border-radius: 2px; }
    .bar { height: 100%; background: var(--accent); transform-origin: left; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  `;

  // Widoczne odliczanie do zamknięcia karty. Kliknięcie lub przejście do karty klawiaturą je zatrzymuje.
  function countdown(card, close, seconds) {
    const text = el("span");
    const bar = el("div", { className: "bar" });
    const timer = el("div", { className: "timer" }, el("div", { className: "track" }, bar), text);
    card.append(timer);

    let left = seconds;
    const show = () => (text.textContent = t("closesIn", left));
    show();
    bar.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }],
      { duration: seconds * 1000, easing: "linear", fill: "forwards" });
    const interval = setInterval(() => {
      left -= 1;
      if (left > 0) show();
      else close();
    }, 1000);

    const stop = () => {
      clearInterval(interval);
      card.removeEventListener("pointerdown", keep, true);
      card.removeEventListener("focusin", keep, true);
    };
    const keep = () => {
      stop();
      timer.remove();
      if (globalThis.extractorCard) globalThis.extractorCard.kept = true;
    };
    card.addEventListener("pointerdown", keep, true);
    card.addEventListener("focusin", keep, true);
    return stop;
  }

  // Karta zaczyna odliczanie, chyba że użytkownik już ją zatrzymał (keep).
  async function openCard(heading, className, keep = false) {
    const autoClose = await NameFormat.loadAutoClose();
    const host = el("div", { id: PANEL_ID, lang: I18n.lang });
    // Shadow DOM oddziela wygląd karty od stylów strony.
    const root = host.attachShadow({ mode: "open" });
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    let stopTimer = () => {};
    const close = () => {
      stopTimer();
      window.removeEventListener("keydown", onKey, true);
      host.remove();
      // Starsza karta nie może wyczyścić odwołania do nowszej.
      if (globalThis.extractorCard?.close === close) globalThis.extractorCard = null;
    };
    window.addEventListener("keydown", onKey, true);
    // Pisanie w karcie nie może uruchamiać skrótów klawiszowych strony.
    for (const type of ["keydown", "keypress", "keyup"]) {
      host.addEventListener(type, (e) => e.stopPropagation());
    }

    const closeButton = el("button", { className: "icon", textContent: "✕", title: `${t("close")} (Esc)`, onclick: close });
    closeButton.setAttribute("aria-label", t("close"));
    const settings = el("button", {
      className: "icon", textContent: "⚙", title: t("settings"),
      onclick: () => chrome.runtime.sendMessage("open-options")
    });
    settings.setAttribute("aria-label", t("settings"));
    const card = el("div", { className: `card ${className}` },
      el("div", { className: "head" },
        logo(), el("div", { className: "title", textContent: heading }), settings, closeButton));
    root.append(el("style", { textContent: CSS }), card);
    document.documentElement.append(host);
    globalThis.extractorCard = { close, url: location.href, kept: keep };
    return { card, startTimer() {
      if (autoClose.enabled && !keep) stopTimer = countdown(card, close, autoClose.seconds);
    } };
  }

  async function showMessage(text) {
    const message = el("div", { className: "message", textContent: text });
    message.setAttribute("role", "alert");
    const { card, startTimer } = await openCard(t("cannotCreate"), "warn");
    card.append(message);
    startTimer();
  }

  async function showItem(item, keep = false) {
    const format = await NameFormat.load();
    const { ids: saved = {} } = await chrome.storage.local.get("ids");
    // Jedyny identyfikator jest dodawany zawsze, więc wybór pojawia się dopiero przy kilku.
    const usable = item.ids.filter(([key]) => NameFormat.usesId(format.mask, key));
    const canChoose = usable.length > 1;
    const enabled = (key) => !canChoose || saved[key] !== false;
    const build = () =>
      NameFormat.build({ ...item, ids: usable.filter(([key]) => enabled(key)) }, format);

    const { card, startTimer } =
      await openCard(item.year ? `${item.title} (${item.year})` : item.title, "", keep);
    const field = el("textarea", { rows: 1, spellcheck: false, value: build() });
    field.setAttribute("aria-label", t("name"));
    const status = el("span", { className: "status" });
    status.setAttribute("role", "status");
    let edited = false;

    const fit = () => {
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight + 2}px`;
    };
    const copy = async (failure) => {
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = t("copied");
      } catch {
        status.textContent = t(failure);
      }
    };
    const copyByHand = () => copy("copyFailed");

    field.oninput = () => {
      // Nazwa jest zawsze jedną linią, także po wklejeniu tekstu.
      if (/[\r\n]/.test(field.value)) field.value = field.value.replace(/[\r\n]+/g, " ");
      edited = true;
      status.textContent = t("edited");
      fit();
    };
    field.onkeydown = (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      copyByHand();
    };
    card.append(field);

    if (canChoose) {
      const list = el("div", { className: "ids" });
      for (const entry of usable) {
        const [key, id] = entry;
        const box = el("input", { type: "checkbox", checked: enabled(key) });
        box.onchange = () => {
          saved[key] = box.checked;
          chrome.storage.local.set({ ids: saved });
          if (!edited) {
            field.value = build();
          } else {
            // Ręczne poprawki zostają: zmienia się tylko nawias z wybranym identyfikatorem.
            const rest = field.value.replace(new RegExp(`[ ._-]?\\[[^\\]]*\\b${id}\\]`), "");
            field.value = box.checked ? rest + format.separator + NameFormat.idTag(entry) : rest;
          }
          fit();
          copyByHand();
        };
        list.append(el("label", {}, box, ID_LABELS[key]));
      }
      card.append(list);
    }

    card.append(el("div", { className: "foot" },
      el("button", { className: "copy", textContent: t("copy"), onclick: copyByHand }), status));
    startTimer();
    fit();

    // Zmiana formatu lub języka w ustawieniach odświeża otwartą kartę, chyba że nazwa była poprawiana ręcznie.
    const onSettings = async (changes) => {
      if (field.isConnected && (edited || !(changes.nameFormat || changes.language))) return;
      chrome.storage.onChanged.removeListener(onSettings);
      if (!field.isConnected) return;
      opening(async () => {
        const kept = globalThis.extractorCard?.kept;
        globalThis.extractorCard?.close();
        await I18n.load();
        await showItem(item, kept);
      });
    };
    chrome.storage.onChanged.addListener(onSettings);

    await copy("clickCopy");
  }

  // Gdy karta się otwiera, kolejne kliknięcia ikony są pomijane, żeby nie powstały dwie karty.
  async function opening(task) {
    if (globalThis.extractorOpening) return;
    globalThis.extractorOpening = true;
    try {
      await task();
    } finally {
      globalThis.extractorOpening = false;
    }
  }

  async function main() {
    // Ponowne kliknięcie ikony zamyka kartę, chyba że strona pokazuje już inny tytuł.
    const open = globalThis.extractorCard;
    open?.close();
    document.getElementById(PANEL_ID)?.remove();
    if (open?.url === location.href) return;

    try {
      await I18n.load();
      await showItem(extract());
    } catch (e) {
      if (!(e instanceof UserMessage)) console.error(e);
      globalThis.extractorCard?.close();
      await showMessage(t(e instanceof UserMessage ? e.message : "readError"));
    }
  }

  opening(main);
})();
