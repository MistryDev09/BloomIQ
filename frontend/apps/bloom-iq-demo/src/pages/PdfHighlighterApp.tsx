// All the React hooks and utilities we need
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
// Default PDF file to show if no other PDF is provided
import myfile from "../assets/pdf/Exam.pdf";
// Styling for the app and PDF highlighter
import "../styles/App.css";
import "react-pdf-highlighter/dist/style.css";
// Our custom auto-highlighting logic
import { initAutoPastPaperHighlighter } from "../components/AutoPastPaperHighlighter";

// Components from the PDF highlighter library
import {
  AreaHighlight,
  Highlight,
  PdfHighlighter,
  PdfLoader,
  Popup,
} from "react-pdf-highlighter";
// TypeScript types for PDF highlighting
import type {
  Content,
  IHighlight,
  NewHighlight,
  ScaledPosition,
} from "react-pdf-highlighter";

// Our custom components for the sidebar and loading spinner
import { Sidebar, Spinner } from "../components";



// Generate a random ID for new highlights
const getNextId = () => String(Math.random()).slice(2);

// Extract highlight ID from the URL hash (for deep linking to specific highlights)
const parseIdFromHash = () =>
  document.location.hash.slice("#highlight-".length);

// Clear the URL hash when we don't need to point to a specific highlight
const resetHash = () => {
  document.location.hash = "";
};

// Small popup that shows when you hover over a highlight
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

// Default PDF file to load if no other is specified
let PRIMARY_PDF_URL = myfile;

export function PdfHighlighterApp() {
  // Get navigation data and URL parameters
  const location = useLocation();
  const searchParams = new URLSearchParams(document.location.search);

  console.log("Location state:", location.state);

  // Figure out which PDF to load - could come from navigation, URL params, or default
  const pdfFromState = location.state?.pdfURL;
  const initialUrl = pdfFromState || searchParams.get("url") || PRIMARY_PDF_URL;
  const fileName = location.state?.fileName || 'document.pdf';

  // Main state variables
  const [url, setUrl] = useState(initialUrl); // Which PDF we're showing
  const [highlights, setHighlights] = useState<Array<IHighlight>>([]); // All the highlights on the PDF
  const [pdfLoaded, setPdfLoaded] = useState(false); // Is the PDF fully loaded?
  // Track when user has selected text but hasn't released mouse yet
  const [pendingSelection, setPendingSelection] = useState<{
    position: ScaledPosition;
    content: Content;
    hideTipAndSelection: () => void;
  } | null>(null);

  // Reference to the PDF viewer container (needed for auto-highlighting)
  const viewerRootRef = useRef<HTMLDivElement | null>(null);


  // Clear all highlights from the PDF
  const resetHighlights = () => {
    setHighlights([]);
  };

  // Remove a specific highlight by its ID
  const removeHighlight = (highlightId: string) => {
    console.log("Removing highlight", highlightId);
    setHighlights((prevHighlights) =>
      prevHighlights.filter((highlight) => highlight.id !== highlightId)
    );
  };

  // Function to scroll the PDF to a specific highlight (gets set by the PDF viewer)
  const scrollViewerTo = useRef((highlight: IHighlight) => {});

  // Scroll to a highlight based on the URL hash (for deep linking)
  const scrollToHighlightFromHash = useCallback(() => {
    const highlight = getHighlightById(parseIdFromHash());
    if (highlight) {
      scrollViewerTo.current(highlight);
    }
  }, [highlights]); // Re-run when highlights change

  // Listen for changes in the URL hash and scroll to the highlighted item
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

  // Handle mouse events for creating highlights
  useEffect(() => {
    const handleMouseUp = () => {
      // When user releases mouse, create the highlight
      if (pendingSelection) {
        console.log("Mouse released - finalizing highlight");
        addHighlight({
          content: pendingSelection.content,
          position: pendingSelection.position,
          comment: { text: "Manual" } // Mark as manually created
        });
        pendingSelection.hideTipAndSelection();
        setPendingSelection(null);
      }
    };

    const handleMouseDown = () => {
      // If user clicks elsewhere, cancel any pending selection
      if (pendingSelection) {
        pendingSelection.hideTipAndSelection();
        setPendingSelection(null);
      }
    };

    // Listen for mouse events on the whole document
    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [pendingSelection]);

  // Set up automatic highlighting once the PDF is fully loaded
  useEffect(() => {
    if (!viewerRootRef.current || !pdfLoaded) return;

    console.log('[App] Initializing auto-highlighter after PDF load');

    // Start the auto-highlighter and get a cleanup function
    const dispose = initAutoPastPaperHighlighter({
      root: viewerRootRef.current,
      addHighlight, // Pass our highlight function so auto-highlighter can add highlights
    });

    // Clean up when component unmounts or PDF changes
    return dispose;
  }, [pdfLoaded]);

  // Debug: log whenever the number of highlights changes
  useEffect(() => {
    console.log('Current highlights count:', highlights.length);
  }, [highlights]);

  // Find a specific highlight by its ID
  const getHighlightById = (id: string) => {
    return highlights.find((highlight) => highlight.id === id);
  };

  // Add a new highlight to the PDF
  const addHighlight = (highlight: NewHighlight) => {
    console.log("Saving highlight", highlight);
    setHighlights((prevHighlights) => [
      { ...highlight, id: getNextId() }, // Give it a unique ID
      ...prevHighlights, // Add to the beginning of the list
    ]);
  };

  // Update an existing highlight (used when user drags to resize area highlights)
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
        // If this is the highlight we want to update, merge the new data
        return id === highlightId
          ? {
              id,
              position: { ...originalPosition, ...position },
              content: { ...originalContent, ...content },
              ...rest,
            }
          : h; // Otherwise, leave it unchanged
      }),
    );
  };


return (
    <div className="App" style={{ display: "flex", height: "100vh" }}>
      {/* Empty navigation area (reserved for future use) */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        zIndex: 1000,
        padding: "10px",
        backgroundColor: "rgba(255, 255, 255, 0.9)"
      }}>
      </div>

      {/* Left sidebar showing all highlights and controls */}
      <Sidebar
        highlights={highlights}
        resetHighlights={resetHighlights}
        removeHighlight={removeHighlight}
        pdfName={fileName}
      />
      {/* Main PDF viewer area */}
      <div
        style={{
          height: "100vh",
          width: "75vw",
          position: "relative",
        }}
        ref={viewerRootRef} // Reference needed for auto-highlighting
      >
        {/* Load the PDF file */}
        <PdfLoader url={url} beforeLoad={<Spinner />}>
          {(pdfDocument) => {
            // Mark PDF as loaded once the document is ready
            if (!pdfLoaded) {
              setTimeout(() => setPdfLoaded(true), 100); // Small delay to ensure everything is ready
            }

            return (
              <PdfHighlighter
                pdfDocument={pdfDocument}
                enableAreaSelection={(event) => event.altKey} // Hold Alt to select areas instead of text
                onScrollChange={resetHash} // Clear URL hash when user scrolls
                scrollRef={(scrollTo) => {
                  scrollViewerTo.current = scrollTo; // Store the scroll function
                  scrollToHighlightFromHash(); // Scroll to any highlight in the URL
                }}
                onSelectionFinished={(
                  position,
                  content,
                  hideTipAndSelection,
                  transformSelection,
                ) => {
                  // User has selected text/area, but we wait for mouse release to create highlight
                  console.log("Selection finished - waiting for mouse release");
                  setPendingSelection({
                    position,
                    content,
                    hideTipAndSelection
                  });
                  return null; // Don't show the default tip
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
                  // Figure out if this is a text highlight or an area/image highlight
                  const isTextHighlight = !highlight.content?.image;

                  // Use different components for text vs area highlights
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
                        // When user drags to resize an area highlight, update it
                        updateHighlight(
                          highlight.id,
                          { boundingRect: viewportToScaled(boundingRect) },
                          { image: screenshot(boundingRect) },
                        );
                      }}
                    />
                  );

                  // Wrap the highlight with a popup that shows on hover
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
                highlights={highlights} // Pass all our highlights to be rendered
              />
            );
          }}
        </PdfLoader>
      </div>
    </div>
  );
}

