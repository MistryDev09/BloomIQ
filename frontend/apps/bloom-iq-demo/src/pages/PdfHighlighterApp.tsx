import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import myfile from "../assets/pdf/Exam.pdf";
import "../styles/App.css";
import "react-pdf-highlighter/dist/style.css";
import { initAutoPastPaperHighlighter } from "../components/AutoPastPaperHighlighter";

import {
  AreaHighlight,
  Highlight,
  PdfHighlighter,
  PdfLoader,
  Popup,
} from "react-pdf-highlighter";
import type {
  Content,
  IHighlight,
  NewHighlight,
  ScaledPosition,
} from "react-pdf-highlighter";

import { Sidebar, Spinner } from "../components";



const getNextId = () => String(Math.random()).slice(2);

const parseIdFromHash = () =>
  document.location.hash.slice("#highlight-".length);

const resetHash = () => {
  document.location.hash = "";
};

const HighlightPopup = ({
  comment,
}: {
  comment: { text: string; };
}) =>
  comment.text ? (
    <div className="Highlight__popup">
      {comment.text}
    </div>
  ) : null;

let PRIMARY_PDF_URL = myfile;

export function PdfHighlighterApp() {
  const location = useLocation();
  const searchParams = new URLSearchParams(document.location.search);


  console.log("Location state:", location.state);

  // Check if PDF data was passed via navigation state from Home.jsx
  const pdfFromState = location.state?.pdfURL;
  const initialUrl = pdfFromState || searchParams.get("url") || PRIMARY_PDF_URL;
  const fileName = location.state?.fileName || 'document.pdf';

  const [url, setUrl] = useState(initialUrl);
  const [highlights, setHighlights] = useState<Array<IHighlight>>([]);
  const [pdfLoaded, setPdfLoaded] = useState(false); 
  // State to track pending selection
  const [pendingSelection, setPendingSelection] = useState<{
    position: ScaledPosition;
    content: Content;
    hideTipAndSelection: () => void;
  } | null>(null);

  const viewerRootRef = useRef<HTMLDivElement | null>(null);


  const resetHighlights = () => {
    setHighlights([]);
  };

  const removeHighlight = (highlightId: string) => {
    console.log("Removing highlight", highlightId);
    setHighlights((prevHighlights) =>
      prevHighlights.filter((highlight) => highlight.id !== highlightId)
    );
  };

  const scrollViewerTo = useRef((highlight: IHighlight) => {});

  const scrollToHighlightFromHash = useCallback(() => {
    const highlight = getHighlightById(parseIdFromHash());
    if (highlight) {
      scrollViewerTo.current(highlight);
    }
  }, [highlights]); //list of highlights

  useEffect(() => {
    window.addEventListener("hashchange", scrollToHighlightFromHash, false);
    return () => {
      window.removeEventListener(
        "hashchange",
        scrollToHighlightFromHash,
        false,
      );
    };
  }, [scrollToHighlightFromHash]);

  useEffect(() => {
    const handleMouseUp = () => {
      if (pendingSelection) {
        console.log("Mouse released - finalizing highlight");
        addHighlight({
          content: pendingSelection.content,
          position: pendingSelection.position,
          comment: { text: "Manual" }
        });
        pendingSelection.hideTipAndSelection();
        setPendingSelection(null);
      }
    };

    const handleMouseDown = () => {
      if (pendingSelection) {
        pendingSelection.hideTipAndSelection();
        setPendingSelection(null);
      }
    };

    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("mousedown", handleMouseDown);
    
    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [pendingSelection]);

  // Initialize auto-highlighter after PDF is loaded
  useEffect(() => {
    if (!viewerRootRef.current || !pdfLoaded) return;

    console.log('[App] Initializing auto-highlighter after PDF load');

    const dispose = initAutoPastPaperHighlighter({
      root: viewerRootRef.current,
      addHighlight,
    });

    return dispose;
  }, [pdfLoaded]);

  useEffect(() => {
    console.log('Current highlights count:', highlights.length);
  }, [highlights]);

  const getHighlightById = (id: string) => {
    return highlights.find((highlight) => highlight.id === id);
  };

  const addHighlight = (highlight: NewHighlight) => {
    console.log("Saving highlight", highlight);
    setHighlights((prevHighlights) => [
      { ...highlight, id: getNextId() },
      ...prevHighlights,
    ]);
  };

  const updateHighlight = (
    highlightId: string,
    position: Partial<ScaledPosition>,
    content: Partial<Content>,
  ) => {
    console.log("Updating highlight", highlightId, position, content);
    setHighlights((prevHighlights) =>
      prevHighlights.map((h) => {
        const {
          id,
          position: originalPosition,
          content: originalContent,
          ...rest
        } = h;
        return id === highlightId
          ? {
              id,
              position: { ...originalPosition, ...position },
              content: { ...originalContent, ...content },
              ...rest,
            }
          : h;
      }),
    );
  };


return (
    <div className="App" style={{ display: "flex", height: "100vh" }}>
      {/* Navigation bar */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        zIndex: 1000,
        padding: "10px",
        backgroundColor: "rgba(255, 255, 255, 0.9)"
      }}>
      </div>

      <Sidebar
        highlights={highlights}
        resetHighlights={resetHighlights}
        removeHighlight={removeHighlight}
        pdfName={fileName}
      />
      <div
        style={{
          height: "100vh",
          width: "75vw",
          position: "relative",
        }}
        ref={viewerRootRef}
      >
        <PdfLoader url={url} beforeLoad={<Spinner />}>
          {(pdfDocument) => {
            // Set pdfLoaded to true when PDF document is available
            if (!pdfLoaded) {
              setTimeout(() => setPdfLoaded(true), 100);
            }

            return (
              <PdfHighlighter
                pdfDocument={pdfDocument}
                enableAreaSelection={(event) => event.altKey}
                onScrollChange={resetHash}
                scrollRef={(scrollTo) => {
                  scrollViewerTo.current = scrollTo;
                  scrollToHighlightFromHash();
                }}
                onSelectionFinished={(
                  position,
                  content,
                  hideTipAndSelection,
                  transformSelection,
                ) => {
                  console.log("Selection finished - waiting for mouse release");
                  setPendingSelection({
                    position,
                    content,
                    hideTipAndSelection
                  });
                  return null;
                }}
                highlightTransform={(
                  highlight,
                  index,
                  setTip,
                  hideTip,
                  viewportToScaled,
                  screenshot,
                  isScrolledTo,
                ) => {
                  const isTextHighlight = !highlight.content?.image;

                  const component = isTextHighlight ? (
                    <Highlight
                      isScrolledTo={isScrolledTo}
                      position={highlight.position}
                    />
                  ) : (
                    <AreaHighlight
                      isScrolledTo={isScrolledTo}
                      highlight={highlight}
                      onChange={(boundingRect) => {
                        updateHighlight(
                          highlight.id,
                          { boundingRect: viewportToScaled(boundingRect) },
                          { image: screenshot(boundingRect) },
                        );
                      }}
                    />
                  );

                  return (
                    <Popup
                      popupContent={<HighlightPopup {...highlight} />}
                      onMouseOver={(popupContent) =>
                        setTip(highlight, (highlight) => popupContent)
                      }
                      onMouseOut={hideTip}
                      key={index}
                    >
                      {component}
                    </Popup>
                  );
                }}
                highlights={highlights}
              />
            );
          }}
        </PdfLoader>
      </div>
    </div>
  );
}

