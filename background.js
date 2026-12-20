chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["i18n.js", "format.js", "content.js"]
    });
  } catch (e) {
    // Strony wewnętrzne przeglądarki i sklep z wtyczkami nie pozwalają na uruchomienie skryptu.
    console.warn("Nie można uruchomić wtyczki na tej stronie:", e.message);
    await chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message === "open-options") chrome.runtime.openOptionsPage();
});
