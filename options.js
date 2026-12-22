const { t } = I18n;
const SETTINGS = ["mask", "letters", "separator"];
const EXAMPLES = [
  { title: "Lost", year: 2004, ids: [["tvdbid", "73739"], ["imdbid", "tt0411008"], ["tmdbid", "4607"]] },
  { title: "The Matrix", year: 1999, ids: [["imdbid", "tt0133093"]] },
  { title: "Mission: Impossible", year: 1996, ids: [["tmdbid", "954"], ["imdbid", "tt0117060"]] }
].map((item) => ({ ...item, name: NameFormat.cleanTitle(item.title) }));
const SAMPLE = { ...EXAMPLES[1], ids: [["tvdbid", "169"], ["imdbid", "tt0133093"], ["tmdbid", "603"]] };

const $ = (id) => document.getElementById(id);
const read = () => Object.fromEntries(SETTINGS.map((key) => [key, $(key).value]));
const write = (format) => SETTINGS.forEach((key) => ($(key).value = format[key]));
// Ostatnio wybrany odstęp: potrzebny, żeby wiedzieć, co zamienić w masce.
let separator;

function el(tag, text, props = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}

function translate() {
  document.documentElement.lang = I18n.lang;
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = t(node.dataset.t);

  const options = Object.entries(NameFormat.TEMPLATES).map(([key, format]) => {
    const note = format === NameFormat.DEFAULT ? ` (${t("byDefault")})` : "";
    return el("option", `${t(key)}${note}: ${format.mask}`, { value: key });
  });
  $("template").replaceChildren(...options, el("option", t("templateCustom"), { value: "custom" }));

  $("fields").replaceChildren(...NameFormat.FIELDS.map((name) => {
    const row = el("tr", "");
    const cell = el("td", "");
    cell.append(el("button", `{${name}}`, { type: "button", onclick: () => insert(`{${name}}`) }));
    const key = `field${name[0].toUpperCase()}${name.slice(1)}`;
    row.append(cell, el("td", t(key)), el("td", "", { id: `example-${name}` }));
    return row;
  }));
}

// Odświeża stronę i zwraca format, jeśli jest poprawny.
function render() {
  const format = read();
  separator = format.separator;
  const match = Object.entries(NameFormat.TEMPLATES)
    .find(([, template]) => SETTINGS.every((key) => template[key] === format[key]));
  $("template").value = match ? match[0] : "custom";

  const examples = NameFormat.values(SAMPLE, format);
  for (const name of NameFormat.FIELDS) $(`example-${name}`).textContent = examples[name];

  const error = NameFormat.maskError(format.mask);
  $("mask").setAttribute("aria-invalid", String(Boolean(error)));
  $("error").textContent = error ? `${t(...error)} ${t("notSaved")}` : "";
  $("status").textContent = "";
  if (error) return null;
  $("preview").replaceChildren(...EXAMPLES.map((item) => el("li", NameFormat.build(item, format))));
  return format;
}

async function save() {
  const format = render();
  if (!format) return;
  await chrome.storage.local.set({ nameFormat: format });
  $("status").textContent = t("saved");
}

function insert(field) {
  const mask = $("mask");
  mask.setRangeText(field, mask.selectionStart, mask.selectionEnd, "end");
  mask.focus();
  save();
}

$("mask").addEventListener("input", save);
$("letters").addEventListener("input", save);
$("separator").addEventListener("input", () => {
  $("mask").value = NameFormat.changeSeparator($("mask").value, separator, $("separator").value);
  save();
});
$("template").addEventListener("input", () => {
  const template = NameFormat.TEMPLATES[$("template").value];
  if (!template) return $("mask").focus();
  write(template);
  save();
});
$("reset").addEventListener("click", () => {
  write(NameFormat.DEFAULT);
  save();
});
// Pokazuje błąd przy liczbie sekund i zwraca ustawienie do zapisu albo null.
function checkAutoClose() {
  const enabled = $("auto-close").checked;
  const text = $("seconds").value.trim();
  const seconds = Number(text);
  const valid = /^\d+$/.test(text) && seconds >= 1 && seconds <= NameFormat.MAX_SECONDS;
  $("seconds").disabled = !enabled;
  $("seconds").setAttribute("aria-invalid", String(enabled && !valid));
  $("seconds-error").textContent = enabled && !valid
    ? `${t("badSeconds", NameFormat.MAX_SECONDS)} ${t("notSaved")}` : "";
  return enabled && !valid ? null : { enabled, seconds: valid ? seconds : null };
}

async function saveAutoClose() {
  $("status").textContent = "";
  const setting = checkAutoClose();
  if (!setting) return;
  // Przy wyłączonym zamykaniu zostaje ostatni poprawny czas.
  setting.seconds ??= (await NameFormat.loadAutoClose()).seconds;
  await chrome.storage.local.set({ autoClose: setting });
  $("status").textContent = t("saved");
}

$("auto-close").addEventListener("input", saveAutoClose);
$("seconds").addEventListener("input", saveAutoClose);
$("language").addEventListener("input", async () => {
  await chrome.storage.local.set({ language: $("language").value });
  await I18n.load();
  translate();
  render();
  checkAutoClose();
  $("status").textContent = t("saved");
});

(async () => {
  $("language").value = await I18n.load();
  translate();
  write(await NameFormat.load());
  const autoClose = await NameFormat.loadAutoClose();
  $("auto-close").checked = autoClose.enabled;
  $("seconds").value = autoClose.seconds;
  $("seconds").max = NameFormat.MAX_SECONDS;
  $("seconds").disabled = !autoClose.enabled;
  $("mask").setSelectionRange($("mask").value.length, $("mask").value.length);
  render();
})();
