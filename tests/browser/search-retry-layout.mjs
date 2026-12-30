/** Read CSS-pixel layout anchors around a search retry screenshot. */
export function measureSearchRetryLayout({ resultTitle, phase }) {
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
  const statusCandidates = visible('#folio-search-status, [role="status"], [aria-live="polite"]');
  const statusText = element => element.textContent?.trim().replace(/\s+/g, " ") ?? "";
  const isPainted = element => {
    for (let node = element; node; node = node.parentElement) {
      if (getComputedStyle(node).opacity === "0") return false;
    }
    return true;
  };
  const readableStatus = statusCandidates.filter(element => {
    const box = rect(element);
    return statusText(element) && box && box.width > 1 && box.height > 1 && isPainted(element);
  });
  const status = readableStatus.filter(
    element =>
      !readableStatus.some(
        other =>
          other !== element && element.contains(other) && statusText(other) === statusText(element)
      )
  );
  const phaseLabel = {
    initializing: /^(?:Searching|正在搜索|搜索中)(?:…|\.{3})?$/i,
    unavailable: /^(?:Search (?:is )?(?:temporarily )?unavailable|搜索暂时不可用)[.。]?$/i,
    recovered: /^(?:\d+ results?)(?: \(\d+ ms\))?$/i,
  }[phase];
  const matchingPhase = status.filter(element => {
    const text = statusText(element);
    return (
      phaseLabel?.test(text) ||
      (phase === "recovered" && /^(?:共)?找到 \d+ 条结果(?:（\d+ ms）)?[。]?$/.test(text))
    );
  });
  const statusAnchor =
    status.length === 1 ? status[0] : matchingPhase.length === 1 ? matchingPhase[0] : null;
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
    status: rect(statusAnchor),
    statusCount: status.length,
    statusMatchedPhaseCount: matchingPhase.length,
    statusAnchorSource: statusAnchor ? (status.length === 1 ? "single" : "phase-label") : null,
    statusCandidateCount: statusCandidates.length,
    result: rect(card ?? title),
    resultAnchor: title ? (card ? "item" : "title") : null,
    filterOptionVisible: (main?.innerText ?? "").includes("fixture-note"),
  };
}
