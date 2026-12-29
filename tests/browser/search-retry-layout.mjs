/** Read CSS-pixel layout anchors around a search retry screenshot. */
export function measureSearchRetryLayout(resultTitle) {
  const main = document.querySelector("main");
  const rect = element => {
    if (!element || getComputedStyle(element).visibility !== "visible") return null;
    const { x, y, width, height } = element.getBoundingClientRect();
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return null;
    return {
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height),
    };
  };
  const visible = selector =>
    [...(main?.querySelectorAll(selector) ?? [])].filter(element => rect(element));
  const inputs = visible('input:is([type="search"], [name="q"])');
  const input = inputs.length === 1 ? inputs[0] : null;
  const status = visible('#folio-search-status, [role="status"], [aria-live="polite"]').filter(
    element => element.textContent?.trim()
  );
  const titles = visible("a, h2, h3, h4, .folio-search-result-title").filter(
    element => element.textContent?.trim() === resultTitle
  );
  const title = titles[0];
  const card = title?.closest('li, article, [role="listitem"]');
  return {
    viewport: { width: window.innerWidth, height: window.innerHeight },
    scrollY: Math.round(window.scrollY),
    main: rect(main),
    form: rect(input?.form ?? input?.closest('[role="search"]')),
    input: rect(input),
    inputCount: inputs.length,
    status: status.length === 1 ? rect(status[0]) : null,
    statusCount: status.length,
    result: rect(card ?? title),
    resultAnchor: title ? (card ? "item" : "title") : null,
    filterOptionVisible: (main?.innerText ?? "").includes("fixture-note"),
  };
}
