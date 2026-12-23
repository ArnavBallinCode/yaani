// Yaani for any website:
//   <script src="https://yaani.angarkar.tech/v1.js" async defer></script>
//   <form action="/apply" method="post">
//     <div class="yaani" data-sitekey="..."></div>
//     <button type="submit">Agree</button>
//   </form>
// Optional: put data-yaani-terms on the element that shows your terms, and Yaani highlights the line it is explaining.
// The locked button is a courtesy. Your server must check the token with /api/v1/siteverify.
(() => {
  "use strict";
  const YAANI = new URL(document.currentScript.src).origin;
  const FIELD = "yaani-response";

  function mount(box) {
    if (box.dataset.ready) return;
    box.dataset.ready = "true";
    const form = box.closest("form");
    const frame = document.createElement("iframe");
    frame.src = `${YAANI}/widget?${new URLSearchParams({ k: box.dataset.sitekey ?? "", o: location.origin })}`;
    frame.title = "Yaani: understand this before you agree";
    frame.allow = "microphone; autoplay";
    frame.style.cssText = "display:block;width:100%;height:420px;border:0;color-scheme:light";
    const field = Object.assign(document.createElement("input"), { type: "hidden", name: FIELD });
    box.append(frame, field);

    const buttons = form ? [...form.querySelectorAll("button:not([type=button]), input[type=submit]")] : [];
    const lock = (locked) => buttons.forEach((button) => { button.disabled = locked; });
    lock(true);

    addEventListener("message", (event) => {
      if (event.origin !== YAANI || event.source !== frame.contentWindow || event.data?.source !== "yaani") return;
      const { type, height, quotes, token } = event.data;
      if (type === "height" && Number.isFinite(height)) frame.style.height = `${Math.min(Math.max(height, 120), 2000)}px`;
      if (type === "quotes" && Array.isArray(quotes)) highlight(quotes.filter((quote) => typeof quote === "string"));
      if (type === "token" && typeof token === "string") {
        field.value = token;
        lock(false);
        const go = box.dispatchEvent(new CustomEvent("yaani:agree", { bubbles: true, cancelable: true, detail: { token } }));
        if (go && form) form.requestSubmit(buttons[0]);
      }
    });
    // Coming back with the browser's Back button must not leave a used token behind.
    addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      field.value = "";
      lock(true);
      frame.src = frame.src;
    });
  }

  /** Marks the exact lines on the page itself, without changing its HTML. */
  function highlight(quotes) {
    const terms = document.querySelector("[data-yaani-terms]");
    if (!terms || !window.CSS?.highlights) return;
    CSS.highlights.delete("yaani");
    const nodes = [];
    let text = "";
    const walker = document.createTreeWalker(terms, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      nodes.push({ node: walker.currentNode, start: text.length });
      text += walker.currentNode.data;
    }
    const place = (offset) => {
      const { node, start } = nodes.findLast((entry) => entry.start <= offset);
      return [node, offset - start];
    };
    const ranges = quotes.flatMap((quote) => {
      const start = text.indexOf(quote);
      if (!quote || start < 0) return [];
      const range = new Range();
      range.setStart(...place(start));
      range.setEnd(...place(start + quote.length - 1));
      range.setEnd(range.endContainer, range.endOffset + 1);
      return [range];
    });
    if (!ranges.length) return;
    CSS.highlights.set("yaani", new Highlight(...ranges));
    // On a phone the terms are above the widget, so scrolling there would take the question away.
    const line = ranges[0].getBoundingClientRect();
    if (terms.hasAttribute("data-yaani-scroll")) {
      // Move only the document pane. Keep the question and controls in place.
      terms.scrollTop += line.top - terms.getBoundingClientRect().top - terms.clientHeight / 3;
      return;
    }
    if (innerWidth >= 900 && (line.top < 0 || line.bottom > innerHeight)) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollBy({ top: line.top - innerHeight / 3, behavior: calm ? "auto" : "smooth" });
    }
  }

  const style = document.createElement("style");
  style.textContent = "::highlight(yaani){background-color:#ffe03d;color:#15171c}";
  document.head.append(style);
  const start = () => document.querySelectorAll(".yaani").forEach(mount);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();
