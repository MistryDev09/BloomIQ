import type { NewHighlight, Scaled } from "../pages/PdfHighlighterApp";

type InitOptions = {
  root: HTMLElement;
  addHighlight: (h: NewHighlight) => void;
  once?: boolean;
  minGapForNewBlockPx?: number;
  lineJoinTolerancePx?: number;
};

const OPTION_RE = /^\s*(?:\(?([a-h]|[ivx]{1,4})\))\s+/i;
const MARKS_RE = /(\[\s*\d+\s*\])|\(\s*\d+\s*marks?\s*\)/i;

function pageNumberFrom(pageEl: Element): number {
  const n = pageEl.getAttribute("data-page-number");
  return n ? parseInt(n, 10) || 0 : Math.max(1, Array.from(pageEl.parentElement?.children || []).indexOf(pageEl as any) + 1);
}

function groupLines(spans: HTMLSpanElement[], layerEl: HTMLElement, tolY: number) {
  const lr = layerEl.getBoundingClientRect();
  const items = spans
    .filter(s => (s.textContent || "").trim().length)
    .map(s => {
      const r = s.getBoundingClientRect();
      const rect = { top: r.top - lr.top, left: r.left - lr.left, width: r.width, height: r.height };
      return { node: s.firstChild as Text, text: (s.textContent || "").replace(/\s+/g, " "), rect, midY: rect.top + rect.height / 2 };
    })
    .sort((a, b) => a.midY - b.midY || a.rect.left - b.rect.left);

  const lines: typeof items[] = [];
  for (const it of items) {
    const last = lines[lines.length - 1];
    if (!last || Math.abs(last[0].midY - it.midY) > tolY) lines.push([it]);
    else last.push(it);
  }
  return lines;
}

export function initAutoPastPaperHighlighter(opts: InitOptions) {
  const { root, addHighlight, once = true, minGapForNewBlockPx = 28, lineJoinTolerancePx = 4 } = opts;
  if (!root) return;

  const dedup = new Set<string>();
  const processedPages = new Set<number>();

  const processPage = (page: HTMLElement) => {
    const pageNumber = pageNumberFrom(page);
    if (processedPages.has(pageNumber)) return 0;

    const textLayer = page.querySelector<HTMLElement>(".textLayer");
    const spans = textLayer?.querySelectorAll<HTMLSpanElement>("span");
    if (!spans?.length) return 0;

    processedPages.add(pageNumber);
    console.log(`[auto] Processing page ${pageNumber}`);

    const pageRect = page.getBoundingClientRect();
    const viewport = { width: pageRect.width, height: pageRect.height };
    const lines = groupLines(Array.from(spans), textLayer, lineJoinTolerancePx);
    const lineTexts = lines.map(ls => ls.map(i => i.text).join(" ").trim());

    // Find question blocks
    const blocks: Array<[number, number]> = [];
    for (let i = 0; i < lineTexts.length; i++) {
      if (!OPTION_RE.test(lineTexts[i])) continue;

      let j = i + 1;
      while (j < lineTexts.length && !OPTION_RE.test(lineTexts[j]) &&
             Math.abs(lines[j][0].midY - lines[j - 1][0].midY) <= minGapForNewBlockPx) {
        j++;
      }

      const text = lineTexts.slice(i, j).join(" ").replace(/\s+/g, " ").trim();
      if (MARKS_RE.test(text)) {
        blocks.push([i, j]);
        i = j - 1;
      }
    }

    console.log(`[auto] page ${pageNumber}: ${blocks.length} blocks detected`);

    // Create highlights
    let created = 0;
    for (const [start, end] of blocks) {
      const first = lines[start]?.[0];
      const last = lines[Math.max(start, end - 1)]?.slice(-1)[0];
      if (!first?.node || !last?.node) continue;

      const range = document.createRange();
      try {
        range.setStart(first.node, 0);
        range.setEnd(last.node, last.node.textContent?.length ?? 0);
      } catch { continue; }

      const clientRects = Array.from(range.getClientRects());
      const viewportRects = clientRects
        .map(rect => ({
          top: rect.top - pageRect.top,
          left: rect.left - pageRect.left,
          width: rect.width,
          height: rect.height
        }))
        .filter(rect => rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.top >= 0);

      if (!viewportRects.length) continue;

      const boundingRect = viewportRects.reduce(
        (acc, rect) => ({
          top: Math.min(acc.top, rect.top),
          left: Math.min(acc.left, rect.left),
          right: Math.max(acc.right, rect.left + rect.width),
          bottom: Math.max(acc.bottom, rect.top + rect.height)
        }),
        { top: Infinity, left: Infinity, right: -Infinity, bottom: -Infinity }
      );

      const scaledBoundingRect: Scaled = {
        x1: boundingRect.left,
        y1: boundingRect.top,
        x2: boundingRect.right,
        y2: boundingRect.bottom,
        width: viewport.width,
        height: viewport.height,
        pageNumber
      };

      const scaledRects: Scaled[] = viewportRects.map(rect => ({
        x1: rect.left,
        y1: rect.top,
        x2: rect.left + rect.width,
        y2: rect.top + rect.height,
        width: viewport.width,
        height: viewport.height,
        pageNumber
      }));

      const text = lineTexts.slice(start, end).join(" ").replace(/\s+/g, " ").trim();
      const key = `${pageNumber}:${text.substring(0, 50)}`;
      if (dedup.has(key)) continue;
      dedup.add(key);

      addHighlight({
        position: { pageNumber, boundingRect: scaledBoundingRect, rects: scaledRects },
        content: { text },
        comment: { text: "Question" },
      });
      created++;
    }

    return created;
  };

  const processAllPages = () => {
    const pages = Array.from(root.querySelectorAll<HTMLElement>(".page"));
    const newPages = pages.filter(page =>
      !processedPages.has(pageNumberFrom(page)) && page.querySelector(".textLayer span")
    );

    if (newPages.length > 0) {
      console.log(`[auto] Processing ${newPages.length} new pages: ${newPages.map(p => pageNumberFrom(p))}`);
      const totalCreated = newPages.reduce((sum, page) => sum + processPage(page), 0);
      console.log(`[auto] Created ${totalCreated} highlights from new pages`);
    }
  };

  const triggerPageRendering = () => {
    const container = root.querySelector('.pdfViewer')?.parentElement as HTMLElement;
    if (!container) return;

    console.log('[auto] Scrolling to render all pages...');
    let scrollPosition = 0;
    const scrollStep = 1000;
    const maxScroll = container.scrollHeight;

    const scrollInterval = setInterval(() => {
      scrollPosition += scrollStep;
      container.scrollTop = scrollPosition;
      setTimeout(processAllPages, 200);

      if (scrollPosition >= maxScroll) {
        clearInterval(scrollInterval);
        container.scrollTop = 0;
        console.log('[auto] Finished processing all pages');
      }
    }, 300);
  };

  // Initial setup
  const start = () => {
    if (root.querySelector(".textLayer span")) {
      console.log("[auto] Starting auto-highlighter");
      setTimeout(() => {
        processAllPages();
        setTimeout(triggerPageRendering, 1000);
      }, 100);
    }
  };

  // Watch for new pages
    /*important*/
  const obs = new MutationObserver(() => {
    if (once && processedPages.size > 6) return;
    setTimeout(processAllPages, 200);
  });

  obs.observe(root, { subtree: true, childList: true });
  start();

  return () => obs.disconnect();
}



