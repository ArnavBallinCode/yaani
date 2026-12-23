// Yaani's summary for any website, with one line and no sign-up:
//   <script src="https://yaani.angarkar.tech/summary.js" async></script>
// Visitors get a button that reads the page's costly terms aloud. Selecting any text offers to explain just that.
// Optional: data-yaani-terms on the element that holds your terms, and <div class="yaani-summary"></div> where the button should go.
(() => {
  "use strict";
  const YAANI = new URL(script.src).origin;
  const { read, highlight, clear, island, offerOnSelection } = globalThis.yaaniPage;
  let panel = null;
  let frame = null;
  let ready = false;
  let job = null;

  const send = (message) => frame?.contentWindow.postMessage({ source: "yaani-page", ...message }, YAANI);
  function deliver() {
    if (!ready || !job) return;
    send({ type: "text", ...job });
    job = null;
  }

  function open(kind, text) {
    job = { kind, text };
    if (!panel) build();
    panel.host.style.display = "block";
    deliver();
    frame.focus();
  }

  function close() {
    panel.host.style.display = "none";
    clear();
    send({ type: "stop" });
  }

  function build() {
    panel = island(`:host{position:fixed;z-index:2147483647;inset:0 0 0 auto;width:min(420px,100vw);box-shadow:0 0 60px -10px rgb(21 23 28/.35)}
      iframe{display:block;width:100%;height:100%;border:0;background:#fff;color-scheme:light}
      @media (max-width:640px){:host{inset:auto 0 0 0;width:100%;height:72vh;height:72dvh;border-radius:18px 18px 0 0;overflow:hidden}}`);
    frame = document.createElement("iframe");
    frame.src = `${YAANI}/summary?${new URLSearchParams({ o: location.origin })}`;
    frame.title = "Yaani: this page's terms in simple words";
    frame.allow = "autoplay";
    panel.root.append(frame);
    document.documentElement.append(panel.host);
    addEventListener("message", (event) => {
      if (event.origin !== YAANI || event.source !== frame.contentWindow || event.data?.source !== "yaani-summary") return;
      const { type, quote, title, lang } = event.data;
      if (type === "ready") { ready = true; deliver(); }
      if (type === "quote" && typeof quote === "string") highlight(quote, String(title ?? ""), String(lang ?? ""), panel.host.getBoundingClientRect());
      if (type === "clear") clear();
      if (type === "read") open("page", read());
      if (type === "close") close();
    });
    addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
  }

  function start() {
    const spot = document.querySelector(".yaani-summary");
    const { host, root } = island(spot ? ":host{display:inline-block}button{font-size:18px;min-height:52px;padding:12px 22px}" : ":host{position:fixed;z-index:2147483645;right:20px;bottom:20px}");
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = "<b>yaani</b> Explain this page";
    button.addEventListener("click", () => open("page", read()));
    root.append(button);
    (spot ?? document.documentElement).append(host);
    offerOnSelection((text) => open("selection", text));
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();
