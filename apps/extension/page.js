// Runs inside the page being read. Shared by the Chrome extension and the script tag at /summary.js.
// It reads only words that are showing, never form fields, and it never sends anything by itself.
globalThis.yaaniPage ??= (() => {
  const SKIP = "script, style, noscript, template, nav, svg, canvas, iframe, input, textarea, select, button, [contenteditable]:not([contenteditable=false]), [aria-hidden=true], [data-yaani-ui]";
  const MARK = "yaani-line";
  const MIN_SELECTION = 20;

  /** The showing text under `root`, and which text node each piece came from. */
  function collect(root) {
    const pieces = [];
    let text = "";
    const visit = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        pieces.push({ node, start: text.length });
        text += node.data;
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || node.matches(SKIP)) return;
      const { display, visibility } = getComputedStyle(node);
      if (display === "none" || visibility === "hidden") return;
      const block = node.tagName === "BR" || !/^(inline|contents|ruby)/.test(display);
      if (block) text += "\n";
      node.childNodes.forEach(visit);
      if (block) text += "\n";
    };
    if (root) visit(root);
    return { pieces, text };
  }

  const tidy = (text) => text.replace(/[^\S\n]+/g, " ").replace(/ ?\n\s*/g, "\n").trim();

  function read() {
    const marked = document.querySelector("[data-yaani-terms]");
    if (marked) return tidy(collect(marked).text);
    const whole = tidy(collect(document.body).text);
    const main = tidy(collect(document.querySelector("main, [role=main], article")).text);
    return main.length * 2 > whole.length ? main : whole;
  }

  const selection = () => {
    const picked = getSelection();
    const element = picked.anchorNode?.parentElement;
    if (element?.closest("input, textarea, [contenteditable]:not([contenteditable=false]), [data-yaani-ui]")) return "";
    const text = tidy(picked.toString());
    return text.length >= MIN_SELECTION ? text : "";
  };

  /** Letters only, so spaces, line breaks and quote marks can differ. `at` leads back to the text. */
  function squash(text) {
    let letters = "";
    const at = [];
    for (let i = 0; i < text.length; i++) {
      if (/[\s\u200b-\u200d\ufeff"'‘’“”]/.test(text[i])) continue;
      const lower = text[i].toLowerCase();
      letters += lower.length === 1 ? lower : text[i];
      at.push(i);
    }
    return { letters, at };
  }

  function clear() {
    globalThis.CSS?.highlights?.delete(MARK);
    pen?.clear();
  }

  let pen = null;
  /** The line being explained, and the part of the page that Yaani's own panel covers. */
  let line = null;
  let panel = null;
  function mark(title, lang) {
    pen ??= globalThis.yaaniPen?.createPen({
      find: () => line,
      avoid: () => (line ? [...line.getClientRects()] : []),
      seat: () => ({ x: bounds().right - 40, y: 24, size: 0.86 }),
      bounds,
    });
    // On a phone the panel leaves too little room for a note.
    pen?.point({ words: "", mark: "underline", note: bounds().bottom < 300 ? "" : title.slice(0, 80), lang });
  }
  function bounds() {
    const beside = panel && panel.top <= 0 && panel.left > 0;
    return { left: 0, top: 0, right: beside ? panel.left : innerWidth, bottom: panel && !beside ? panel.top : innerHeight };
  }

  /** Marks a line on the page without changing its HTML, and sends the pen there with the point's title. False if the line is not showing. */
  function highlight(quote, title = "", lang = "", covered = null) {
    clear();
    panel = covered;
    if (!globalThis.CSS?.highlights) return false;
    const { pieces, text } = collect(document.body);
    const page = squash(text);
    const wanted = squash(quote).letters;
    const found = wanted ? page.letters.indexOf(wanted) : -1;
    if (found < 0) return false;
    const place = (offset) => {
      const { node, start } = pieces.findLast((piece) => piece.start <= offset);
      return [node, offset - start];
    };
    const range = new Range();
    range.setStart(...place(page.at[found]));
    const [node, offset] = place(page.at[found + wanted.length - 1]);
    range.setEnd(node, offset + 1);
    addStyle();
    CSS.highlights.set(MARK, new Highlight(range));
    line = range;
    mark(title, lang);
    const box = range.getBoundingClientRect();
    // On a phone the panel covers the lower part of the page.
    const phone = innerWidth <= 640;
    if (box.top < 60 || box.bottom > innerHeight * (phone ? 0.27 : 1) - (phone ? 0 : 60)) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      range.startContainer.parentElement.scrollIntoView({ block: phone ? "start" : "center", behavior: calm ? "auto" : "smooth" });
    }
    return true;
  }

  let sheet;
  function addStyle() {
    if (sheet) return;
    sheet = new CSSStyleSheet();
    sheet.replaceSync(`::highlight(${MARK}){background-color:#ffe03d;color:#15171c}`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }

  /** A box that the page's own styles cannot reach. */
  function island(css) {
    const host = document.createElement("div");
    host.dataset.yaaniUi = "";
    const root = host.attachShadow({ mode: "open" });
    const styles = new CSSStyleSheet();
    styles.replaceSync(`:host{all:initial}*{box-sizing:border-box}
      button{font:600 16px/1.2 system-ui,sans-serif;color:#fff;background:#2238c7;border:0;border-radius:24px;min-height:44px;padding:10px 18px;cursor:pointer;display:inline-flex;align-items:center;gap:9px;box-shadow:0 1px 2px rgb(21 23 28/.2),0 8px 24px -8px rgb(21 23 28/.45)}
      button:hover{background:#17289a}button:focus-visible{outline:3px solid #15171c;outline-offset:3px}
      b{background:#ffe03d;color:#15171c;padding:1px 6px 2px;border-radius:3px;font-weight:700}${css}`);
    root.adoptedStyleSheets = [styles];
    return { host, root };
  }

  /** Shows a small button beside selected text, and calls back with that text when it is pressed. */
  let watching = false;
  function offerOnSelection(explain) {
    if (watching) return;
    watching = true;
    const { host, root } = island(":host{position:fixed;z-index:2147483646;display:none}");
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = "<b>yaani</b> Explain this";
    // Pressing the button must not clear the selection before it is read.
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    let text = "";
    button.addEventListener("click", () => {
      host.style.display = "none";
      explain(text);
    });
    root.append(button);
    document.documentElement.append(host);
    let timer;
    const hide = () => { host.style.display = "none"; };
    document.addEventListener("selectionchange", () => {
      hide();
      clearTimeout(timer);
      timer = setTimeout(() => {
        text = selection();
        if (!text) return;
        const boxes = getSelection().getRangeAt(0).getClientRects();
        const last = boxes[boxes.length - 1];
        if (!last) return;
        host.style.display = "block";
        host.style.left = `${Math.max(8, Math.min(last.right - 60, innerWidth - 190))}px`;
        host.style.top = `${Math.max(8, Math.min(last.bottom + 10, innerHeight - 56))}px`;
      }, 350);
    });
    addEventListener("scroll", hide, { passive: true, capture: true });
  }

  return { read, selection, highlight, clear, island, offerOnSelection };
})();
