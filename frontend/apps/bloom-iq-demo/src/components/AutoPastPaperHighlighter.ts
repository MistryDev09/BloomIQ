import type { NewHighlight, Scaled } from "../pages/PdfHighlighterApp"; //importing coordinate scaling

type InitOptions = {
  root: HTMLElement;
  addHighlight: (h: NewHighlight) => void;
  once?: boolean;
  minGapForNewBlockPx?: number;
  lineJoinTolerancePx?: number;
};

// Regex to detect option/sub-part lines like "a)", "(b)", "i)" at the start of a line.
// Note: This is focused on a–h and short roman numerals i/ii/iii/iv/x; it does not catch numeric bullets, etc.
const OPTION_RE = /^\s*(?:\(?([a-z]|[ivx]{1,4})\))\s+/i;

// Regex to detect marks in either "[6]" or "(6 mark[s])" formats within a block of text
const MARKS_RE = /(\[\s*\d+\s*\])|\(\s*\d+\s*marks?\s*\)/i;



// gets the page number from a page element in the DOMS (Document object Model)
function pageNumberFrom(pageEl: Element): number {
  const n = pageEl.getAttribute("data-page-number");
  return n ? parseInt(n, 10) || 0 : Math.max(1, Array.from(pageEl.parentElement?.children || []).indexOf(pageEl as any) + 1);
}


// Group raw PDF text spans into visual "lines" by proximity in Y (midline) within a given text layer.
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
  // Primary sort by vertical position, tie-break by left (reading order)

  const lines: typeof items[] = [];
  for (const it of items) {
    const last = lines[lines.length - 1];
    if (!last || Math.abs(last[0].midY - it.midY) > tolY) lines.push([it]);
    else last.push(it);
  }
  return lines;
}

// Entry point: scan the rendered PDF DOM to auto-detect question blocks and emit highlights
export function initAutoPastPaperHighlighter(opts: InitOptions) {
  const { root, addHighlight, once = true, minGapForNewBlockPx = 28, lineJoinTolerancePx = 4 } = opts;
  if (!root) return;

  // Simple dedup to avoid re-highlighting identical text prefixes on same page
  const dedup = new Set<string>();
  // tracks already processed pages to avoid reprocessing
  const processedPages = new Set<number>();

  //Process a single PDF page element to find and highlight question blocks
  const processPage = (page: HTMLElement) => {
    const pageNumber = pageNumberFrom(page);
    if (processedPages.has(pageNumber)) return 0;

    // Get all text spans on the page
    const textLayer = page.querySelector<HTMLElement>(".textLayer");
    const spans = textLayer?.querySelectorAll<HTMLSpanElement>("span");
    if (!spans?.length) return 0;

    processedPages.add(pageNumber);
    console.log(`[auto] Processing page ${pageNumber}`);

    // Viewport metrics relative to page for scaling highlight coordinates
    const pageRect = page.getBoundingClientRect();
    const viewport = { width: pageRect.width, height: pageRect.height };

    //forms the visual lines from the spans
    const lines = groupLines(Array.from(spans), textLayer, lineJoinTolerancePx);
    const lineTexts = lines.map(ls => ls.map(i => i.text).join(" ").trim());

    // Find question blocks
    // Strategy: a block starts where an OPTION_RE line occurs and extends while subsequent lines
    // are (a) not a new option and (b) vertically close enough to be considered part of the same block.
    const blocks: Array<[number, number]> = [];
    for (let i = 0; i < lineTexts.length; i++) {
      if (!OPTION_RE.test(lineTexts[i])) continue;


      let j = i + 1;
      // Grow the block while next line is not a new option and remains within vertical gap threshold
      while (j < lineTexts.length && !OPTION_RE.test(lineTexts[j]) &&
             Math.abs(lines[j][0].midY - lines[j - 1][0].midY) <= minGapForNewBlockPx) {
        j++;
      }

      // Join the block to check for a marks pattern; only accept as question block if marks are found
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
        // Anchor range from the first text node in the first line to the last text node in the last line
      const first = lines[start]?.[0];
      const last = lines[Math.max(start, end - 1)]?.slice(-1)[0];
      if (!first?.node || !last?.node) continue;

      const range = document.createRange();
      try {
        range.setStart(first.node, 0);
        range.setEnd(last.node, last.node.textContent?.length ?? 0);
      } catch { continue; }

        // Convert DOM range to client rects, then to page-viewport-relative rects
      const clientRects = Array.from(range.getClientRects());
      const viewportRects = clientRects
        .map(rect => ({
          top: rect.top - pageRect.top,
          left: rect.left - pageRect.left,
          width: rect.width,
          height: rect.height
        }))// Filter out degenerate or off-page rectangles
        .filter(rect => rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.top >= 0);

      if (!viewportRects.length) continue;

      // Compute an overall bounding rectangle from individual line rects
      const boundingRect = viewportRects.reduce(
        (acc, rect) => ({
          top: Math.min(acc.top, rect.top),
          left: Math.min(acc.left, rect.left),
          right: Math.max(acc.right, rect.left + rect.width),
          bottom: Math.max(acc.bottom, rect.top + rect.height)
        }),
        { top: Infinity, left: Infinity, right: -Infinity, bottom: -Infinity }
      );

      // Scale into app's Scaled coordinate format for the block
      const scaledBoundingRect: Scaled = {
        x1: boundingRect.left,
        y1: boundingRect.top,
        x2: boundingRect.right,
        y2: boundingRect.bottom,
        width: viewport.width,
        height: viewport.height,
        pageNumber
      };

      // And for each line fragment rect inside the block
      const scaledRects: Scaled[] = viewportRects.map(rect => ({
        x1: rect.left,
        y1: rect.top,
        x2: rect.left + rect.width,
        y2: rect.top + rect.height,
        width: viewport.width,
        height: viewport.height,
        pageNumber
      }));


      // Dedup by page + text prefix to avoid duplicate highlights on reprocessing
      const text = lineTexts.slice(start, end).join(" ").replace(/\s+/g, " ").trim();
      const key = `${pageNumber}:${text.substring(0, 50)}`;
      if (dedup.has(key)) continue;
      dedup.add(key);

      //Create the highlight using the package function
      addHighlight({
        position: { pageNumber, boundingRect: scaledBoundingRect, rects: scaledRects },
        content: { text },
        comment: { text: "Question" },
      });
      created++;
    }

    return created;
  };

  // Scan any .page elements under root that weren’t processed yet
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

  // Force-render pages by scrolling the container so lazy-rendered textLayers appear, then process them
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

  // Watch for new pages being added (e.g., as the PDF viewer renders lazily)
  // important: lightweight guard to avoid runaway work if 'once' is true
  const obs = new MutationObserver(() => {
    if (once && processedPages.size > 6) return;
    setTimeout(processAllPages, 200);
  });

  // Observe subtree for new .page/.textLayer content
  obs.observe(root, { subtree: true, childList: true });
  start();

  return () => obs.disconnect();
}



