import React, { useState } from 'react';
import type { IHighlight } from "./react-pdf-highlighter";
import { Link } from "react-router-dom";

interface Props {
  highlights: Array<IHighlight>;
  resetHighlights: () => void;
  removeHighlight: (highlightId: string) => void; // New prop for removing individual highlights
}

interface AnalysisResult {
  text: string;
  clean_text: string;
  mark: number | null;
  classifications: Array<{
    label: string;
    confidence_score: number;
    confidence_percentage: string;
  }>;
}

const updateHash = (highlight: IHighlight) => {
  document.location.hash = `highlight-${highlight.id}`;
};

declare const APP_VERSION: string;

export function Sidebar({
  highlights,
  resetHighlights,
  removeHighlight, // Accept the new prop
}: Props) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const downloadAsJSON = (data: any, filename: string) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const analyzeHighlights = async () => {
  if (highlights.length === 0) {
    alert('No highlights to analyze!');
    return;
  }

  setIsAnalyzing(true);

  try {
    // Reverse highlights before extracting text
    const highlightTexts = highlights
      .slice() // clone array to avoid mutating original
      .reverse()
      .map(highlight => highlight.content.text)
      .filter(text => text && text.trim().length > 0);

    if (highlightTexts.length === 0) {
      alert('No text content found in highlights!');
      return;
    }

    const response = await fetch('http://localhost:5001/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ texts: highlightTexts }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const results = await response.json();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const analysisReport = {
      metadata: {
        analysis_date: new Date().toISOString(),
        total_highlights: highlights.length,
        analyzed_highlights: results.length,
        model_used: "uw-vta/bloominzer-0.1"
      },
      highlights: results.map((result: AnalysisResult, index: number) => ({
        highlight_number: index + 1,
        // also reverse lookup into original highlights
        page_number: highlights[highlights.length - 1 - index]?.position?.pageNumber || 'N/A',
        original_text: highlights[highlights.length - 1 - index]?.content?.text || result.text,
        clean_text: result.clean_text,
        mark: result.mark,
        classifications: result.classifications
      }))
    };

    downloadAsJSON(analysisReport, `bloomiq-analysis-${timestamp}.json`);

  } catch (error) {
    console.error('Analysis failed:', error);
  } finally {
    setIsAnalyzing(false);
  }
};

  return (
    <div className="sidebar" style={{ width: "25vw" }}>
      <div className="description" style={{ padding: "1rem" }}>
        <h2 style={{ marginBottom: "1rem" }}>
        BloomIQ
        </h2>
      </div>
      
      {/* Analysis Button - Only addition */}
      {highlights.length > 0 && (
        <div style={{ padding: "1rem", borderBottom: "1px solid #ccc" }}>
          <button
            type="button"
            onClick={analyzeHighlights}
            disabled={isAnalyzing}
            style={{
              width: "100%",
              padding: "0.75rem",
              backgroundColor: isAnalyzing ? "#ccc" : "#007bff",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: isAnalyzing ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: "bold"
            }}
          >
            {isAnalyzing ? "Analyzing..." : "📥 Analyze & Download"}
          </button>
        </div>
      )}

      <ul className="sidebar__highlights">
        {highlights.map((highlight, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: This is an example app
            key={index}
            className="sidebar__highlight"
          >
            <div
              onClick={() => {
                updateHash(highlight);
              }}
              style={{ cursor: "pointer", flex: 1 }}
            >
              <strong>{highlight.comment.text}</strong>
              {highlight.content.text ? (
                <blockquote style={{ marginTop: "0.5rem" }}>
                  {`${highlight.content.text.slice(0, 90).trim()}...`}
                </blockquote>
              ) : null}
              {highlight.content.image ? (
                <div
                  className="highlight__image"
                  style={{ marginTop: "0.5rem" }}
                >
                  <img src={highlight.content.image} alt={"Screenshot"} />
                </div>
              ) : null}
            </div>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.5rem" }}>
              <div className="highlight__location">
                Page {highlight.position.pageNumber}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the highlight navigation
                  removeHighlight(highlight.id);
                }}
                style={{ padding: "0.1rem"}}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {highlights.length > 0 ? (
        <div style={{ padding: "1rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <button type="button" onClick={resetHighlights}>
            Reset highlights
          </button>
          <button type="button"> 
            <Link to="/Analytics" style={{ textDecoration: 'none', color: 'inherit' }}>Analyse</Link>
          </button>
        </div>
      ) : null}
    </div>
  );
}