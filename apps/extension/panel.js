// The panel shows Yaani's own page in a frame and passes it the text. All reading and speaking happens on Yaani's server.
const YAANI = "https://yaani.angarkar.tech";
const hello = document.getElementById("hello");
const status = document.getElementById("status");
let frame = null;
let ready = false;
let job = null;
let tabId = null;

const send = (message) => frame.contentWindow.postMessage({ source: "yaani-page", ...message }, YAANI);

function deliver() {
  if (!ready || !job) return;
  send(job.unreadable ? { type: "unreadable" } : { type: "text", kind: job.kind, text: job.text });
  tabId = job.tabId;
  job = null;
}

async function take(next) {
  if (!next) return;
  job = next;
  // The text is held only until the panel has it.
  await chrome.storage.session.remove("job");
  deliver();
}

const onPage = (func, args = []) =>
  chrome.scripting.executeScript({ target: { tabId }, func, args }).then(([{ result }]) => result, () => null);

function open() {
  hello.hidden = true;
  status.hidden = false;
  frame = document.createElement("iframe");
  frame.src = `${YAANI}/summary?${new URLSearchParams({ o: location.origin })}`;
  frame.title = "Yaani: this page's terms in simple words";
  frame.allow = "autoplay";
  frame.hidden = true;
  document.body.append(frame);
  setTimeout(() => { if (!ready) status.textContent = "Yaani can't be reached right now. Check your connection, then close and open this panel."; }, 10_000);
}

addEventListener("message", async (event) => {
  if (event.origin !== YAANI || event.source !== frame?.contentWindow || event.data?.source !== "yaani-summary") return;
  const { type, quote, title, lang } = event.data;
  if (type === "ready") {
    ready = true;
    frame.hidden = false;
    status.hidden = true;
    deliver();
  }
  if (tabId === null) return;
  if (type === "quote" && typeof quote === "string") onPage((...point) => yaaniPage.highlight(...point), [quote, String(title ?? ""), String(lang ?? "")]);
  if (type === "clear") onPage(() => yaaniPage.clear());
  if (type === "read") {
    const text = await onPage(() => yaaniPage.read());
    send(text ? { type: "text", kind: "page", text } : { type: "unreadable" });
  }
});

chrome.storage.session.onChanged.addListener(({ job: change }) => { void take(change?.newValue); });
document.getElementById("start").addEventListener("click", async () => {
  await chrome.storage.local.set({ told: true });
  open();
});

const [{ job: waiting }, { told }] = await Promise.all([chrome.storage.session.get("job"), chrome.storage.local.get("told")]);
void take(waiting);
if (told) open();
else {
  hello.hidden = false;
  status.hidden = true;
}
