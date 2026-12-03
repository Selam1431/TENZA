/**
 * Prints a plain-text receipt on its own page, without the rest of the site around it.
 * Uses a hidden same-origin frame, so the site's own layout and styles are untouched.
 */
export function printReceipt(text: string, title: string) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  Object.assign(frame.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
  frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>@page{margin:14mm}body{margin:0;font:12px/1.5 "Courier New",Courier,monospace;color:#000}pre{margin:0 auto;max-width:42em;white-space:pre-wrap}</style>
</head><body><pre>${esc(text)}</pre></body></html>`;
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return;
    w.focus();
    w.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  document.body.appendChild(frame);
}
