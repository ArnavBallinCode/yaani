// Reads a page only when the person asks: the toolbar button, the right-click menu, or the button beside selected text.
// Each of those opens the side panel first, because Chrome allows that only straight after a click.
const MENU = "explain-selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: MENU, title: "Explain with Yaani", contexts: ["selection"] });
});

/** Some Chromium browsers have no side panel. A small window does the same job there. */
function openPanel(windowId) {
  const inWindow = async () => {
    const [open] = await chrome.runtime.getContexts({ contextTypes: ["TAB"], documentUrls: [chrome.runtime.getURL("panel.html")] });
    if (open) return chrome.windows.update(open.windowId, { focused: true });
    return chrome.windows.create({ url: "panel.html", type: "popup", width: 440, height: 760 });
  };
  if (!chrome.sidePanel?.open) return void inWindow();
  chrome.sidePanel.open({ windowId }).catch(inWindow);
}

const hand = (job) => chrome.storage.session.set({ job: { ...job, at: Date.now() } });

async function prepare(tabId) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ["pen.js", "page.js"] });
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      yaaniPage.offerOnSelection((text) => chrome.runtime.sendMessage({ explain: text }));
      const picked = yaaniPage.selection();
      return picked ? { kind: "selection", text: picked } : { kind: "page", text: yaaniPage.read() };
    },
  });
  return result;
}

chrome.action.onClicked.addListener((tab) => {
  openPanel(tab.windowId);
  // Chrome's own pages, its web store and PDFs cannot be read.
  prepare(tab.id).then((read) => hand({ tabId: tab.id, ...read }), () => hand({ tabId: tab.id, unreadable: true }));
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU || !info.selectionText) return;
  openPanel(tab.windowId);
  const give = () => hand({ tabId: tab.id, kind: "selection", text: info.selectionText });
  // Selected text still works where the page itself cannot be read, such as a PDF.
  prepare(tab.id).then(give, give);
});

chrome.runtime.onMessage.addListener((message, { tab, id }) => {
  if (id !== chrome.runtime.id || !tab || typeof message?.explain !== "string") return;
  openPanel(tab.windowId);
  hand({ tabId: tab.id, kind: "selection", text: message.explain });
});
