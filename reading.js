// Shared by static pages and the graph. The text always comes from the catalog.
function howTo(text) {
  const escape = (s) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const steps = text.trim().split(/(?<=。)|(?<=[.!?])(?=\s+[A-Z])\s*/u);
  if (steps.length < 2) return `<p>${escape(text)}</p>`;
  return `<ol class="directions">${steps.map((s) => `<li>${escape(s)}</li>`).join("")}</ol>`;
}
if (typeof module !== "undefined") module.exports = howTo;
