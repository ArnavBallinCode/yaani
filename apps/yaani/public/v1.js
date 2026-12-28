// Yaani for any website:
//   <script src="https://yaani.angarkar.tech/v1.js" async defer></script>
//   <form action="/apply" method="post">
//     <div class="yaani" data-sitekey="..."></div>
//     <button type="submit">Agree</button>
//   </form>
// Optional: put data-yaani-terms on the element that shows your terms. Yaani scrolls to the line it is explaining, and its pen marks the words.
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
      if (type === "height" && Number.isFinite(height)) {
        frame.style.height = `${Math.min(Math.max(height, 120), 2000)}px`;
        tellTerms(true);
      }
      if (type === "quotes") {
        // During a question, return the document pane to the rule being tested.
        // An explanation or an answer to the reader's own question takes priority.
        const lines = strings(quotes);
        if (!lines.length && terms() && isPane() && typeof event.data.checkClause === "string") {
          lines.push(event.data.checkClause);
        }
        highlight(lines);
        pen?.clear();
        const understood = strings(event.data.understood);
        const tick = understood.length > ticked && termsVisible() ? rangesOf([understood.at(-1)])[0] : null;
        ticked = understood.length;
        if (tick && !marked.length) scrollTo(tick);
        pen?.ticks(understood);
        clearTimeout(settle);
        settle = setTimeout(uncover, 350, event.data.step === true);
      }
      if (type === "pen") drive(event.data);
      if (type === "token" && typeof token === "string") {
        field.value = token;
        lock(false);
        const go = box.dispatchEvent(new CustomEvent("yaani:agree", { bubbles: true, cancelable: true, detail: { token } }));
        if (go && form) form.requestSubmit(buttons[0]);
      }
    });
    // The widget needs to know who should draw: the pen on this page, or its own when the terms are off screen, as on a phone.
    let told = null;
    let ticked = 0;
    let settle = 0;
    /** Wait for the new step to resize. On a phone, the previous Next button
     * can be so far down that the new question is above the screen. */
    const uncover = (step) => {
      const own = frame.getBoundingClientRect();
      const behavior = calm() ? "auto" : "smooth";
      if (!terms() || !isPane()) {
        // Never move a host on load, when the visitor has left the widget,
        // or on a wide page where the pen is following the agreement.
        if (!step || document.activeElement !== frame || innerWidth >= 900 || own.bottom <= 0 || own.top >= innerHeight) return;
        const margin = 12;
        const lastTop = Math.max(margin, innerHeight - own.height - margin);
        const target = Math.min(Math.max(margin, own.top), lastTop);
        if (Math.abs(own.top - target) > 1) scrollBy({ top: own.top - target, behavior });
        return;
      }
      // The host keeps a separate pane of terms pinned above the widget.
      const box = terms().getBoundingClientRect();
      const isAbove = box.left < own.right && box.right > own.left && box.top < own.top + own.height / 2;
      if (isAbove && box.bottom > 0 && box.bottom > own.top) scrollBy({ top: own.top - box.bottom - 6, behavior });
    };
    const tellTerms = (again) => {
      const visible = Boolean(pen) && termsVisible();
      if (visible === told && !again) return;
      told = visible;
      frame.contentWindow?.postMessage({ source: "yaani-page", type: "terms", visible }, YAANI);
    };
    penReady.then((createPen) => {
      if (!createPen || pen || !terms()) return;
      pen = createPen({
        find: (words) => rangesOf([words])[0] ?? null,
        avoid: () => marked.flatMap((range) => [...range.getClientRects()]),
        seat: () => { const { left, top, width } = frame.getBoundingClientRect(); return { x: left + Math.min(140, width / 2), y: top + 18, size: 0.72 }; },
        bounds: visibleTerms,
        onTap: () => frame.contentWindow?.postMessage({ source: "yaani-page", type: "tap" }, YAANI),
      });
      document.documentElement.toggleAttribute("data-yaani-pen", true);
      tellTerms(true);
    });
    for (const name of ["scroll", "resize"]) addEventListener(name, () => tellTerms(false), { capture: true, passive: true });

    // Coming back with the browser's Back button must not leave a used token behind.
    addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      field.value = "";
      lock(true);
      frame.src = frame.src;
    });
  }

  const strings = (list) => (Array.isArray(list) ? list.filter((item) => typeof item === "string") : []);
  const terms = () => document.querySelector("[data-yaani-terms]");
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isPane = () => terms().hasAttribute("data-yaani-scroll");
  // If the pen cannot load, the plain highlight below still works.
  const penReady = import(`${YAANI}/pen.js`).then(({ createPen }) => createPen, () => null);
  let pen = null;
  /** The lines being explained now. */
  let marked = [];

  /** The part of the terms on screen, with a little room around text that is not in its own scrolling box. */
  function visibleTerms() {
    const box = terms().getBoundingClientRect();
    const room = isPane() ? 0 : 1;
    return {
      left: Math.max(0, box.left - 12 * room), right: Math.min(innerWidth, box.right + 24 * room),
      top: Math.max(0, box.top - 110 * room), bottom: Math.min(innerHeight, box.bottom + 110 * room),
    };
  }

  function termsVisible() {
    if (!terms()) return false;
    // On a phone the terms are above the widget, so scrolling there would take the question away.
    if (!isPane()) return innerWidth >= 900;
    const { top, bottom } = visibleTerms();
    return bottom - top >= 150;
  }

  /** What the widget asks the pen to do. */
  function drive({ act, words, mark, note, lang, mood, level, hidden }) {
    if (!pen) return;
    if (act === "point" && typeof words === "string") {
      const range = rangesOf([words])[0];
      if (range) scrollTo(range);
      pen.point({ words, mark: mark === "circle" ? "circle" : "underline", note: typeof note === "string" ? note.slice(0, 60) : "", lang: typeof lang === "string" ? lang : "" });
    }
    if (act === "rest") pen.rest();
    if (act === "face" && typeof mood === "string") pen.face(mood, Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0);
    if (act === "hide") {
      pen.hide(hidden === true);
      document.documentElement.toggleAttribute("data-yaani-pen", hidden !== true);
    }
  }

  function rangesOf(quotes) {
    const root = terms();
    if (!root) return [];
    const nodes = [];
    let text = "";
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      nodes.push({ node: walker.currentNode, start: text.length });
      text += walker.currentNode.data;
    }
    const place = (offset) => {
      const { node, start } = nodes.findLast((entry) => entry.start <= offset);
      return [node, offset - start];
    };
    return quotes.flatMap((quote) => {
      // The page may break a line, or indent it, anywhere between two words.
      const found = quote && new RegExp(quote.trim().split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+")).exec(text);
      if (!found) return [];
      const start = found.index;
      const range = new Range();
      range.setStart(...place(start));
      range.setEnd(...place(start + found[0].length - 1));
      range.setEnd(range.endContainer, range.endOffset + 1);
      return [range];
    });
  }

  /** Marks the exact lines on the page itself, without changing its HTML. */
  function highlight(quotes) {
    if (!terms()) return;
    marked = rangesOf(quotes);
    if (window.CSS?.highlights) {
      CSS.highlights.delete("yaani");
      if (marked.length) CSS.highlights.set("yaani", new Highlight(...marked));
    }
    if (marked.length) scrollTo(marked[0]);
  }

  /** Brings a line into view, with room under it for the pen's note. */
  function scrollTo(range) {
    const root = terms();
    const line = range.getBoundingClientRect();
    const behavior = calm() ? "auto" : "smooth";
    if (isPane()) {
      // Move only the document pane. Keep the question and controls in place.
      const box = root.getBoundingClientRect();
      if (line.top < box.top + 12 || line.bottom > box.bottom - 110) {
        // A long fee clause can fill almost the entire pane on a small phone.
        const inset = Math.max(0, Math.min(root.clientHeight / 4, (root.clientHeight - line.height) / 2));
        root.scrollBy({ top: line.top - box.top - inset, behavior });
      }
    } else if (innerWidth >= 900 && (line.top < 0 || line.bottom > innerHeight - 110)) {
      scrollBy({ top: line.top - innerHeight / 3, behavior });
    }
  }

  const style = document.createElement("style");
  style.textContent = "::highlight(yaani){background-color:#ffe03d;color:#15171c}[data-yaani-pen] ::highlight(yaani){background-color:#fff3a8}";
  document.head.append(style);
  const start = () => document.querySelectorAll(".yaani").forEach(mount);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();
