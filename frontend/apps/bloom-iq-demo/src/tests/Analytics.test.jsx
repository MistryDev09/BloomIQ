import { render, screen, waitFor } from "@testing-library/react";

import { Analytics } from "../pages/Analytics";
import { MemoryRouter } from 'react-router-dom'
import { expect } from "vitest";

// mock fetch globally
beforeEach(() => {
  global.fetch = vi.fn((url) => {
    
  console.log("FETCH CALLED WITH:", url);

    if (url.includes("session_previews")) {
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve([
            { _id: "s1", paper: "CSC2001F 2025", numQuestions: 3 },
          ]),
      });
    }

    if (url.includes("get_questions_from_document")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([
          {
            _id: "q1",
            text: "What is",
            mark: 1,
            classifications: [{ label: "Knowledge", score: 0.9 }],
          },
        ]),
      });
    }

    if (url.includes("get_pie_chart")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          pie_chart_data: [
            { category: "Knowledge", marks: 10, percentage: 50 },
          ],
        }),
      });
    }

    if (url.includes("get_statistics")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          flags: { reviewed: 2 },
        }),
      });
    }
  
    if (url.includes("summary_stats")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ 
          totalQuestions: 3,
          totalMarks: 12,
          averageMark: 4,
          averageConfidence: 85,
          uniqueCategories: 3,
          markRanges: { "0-10": 1, "11-20": 2 },
          sessionDate: new Date().toISOString(),
        }),
      });
    }
    if (url.includes("pie-data")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          pie_chart_data: [{ category: "Knowledge", marks: 10, percentage: 50 }],
        }),
      });
    }
    if (url.includes("radar-data")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([
          { category: "Knowledge", actual: 10, target: 12 },
        ]),
      });
    }
    if (url.includes("get-session-results")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([
          {
            _id: "q1",
            text: "What is",
            mark: 1,
            classifications: [{ label: "Knowledge", score: 0.9 }],
          },
        ]),
      });
    }
    if (url.includes("session") && url.includes("latest")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ _id: "s1" }),
      });
    }
    return Promise.reject(new Error("Unknown endpoint"));
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Analytics page", () => {
  test("renders loading state first", () => {
    render(<MemoryRouter> <Analytics /> </MemoryRouter>);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  test("renders summary stats after fetch", async () => {
    render(<MemoryRouter> <Analytics /> </MemoryRouter>);

    const element = await screen.findAllByText(/Total Questions/i);
    expect(element.length).toBeGreaterThan(0); // check for its presence

    expect(screen.getByText("85%")).toBeInTheDocument(); // from summaryStats
  });

  test("renders question table after fetch", async () => {
    render(<MemoryRouter> <Analytics /> </MemoryRouter>);
  
    const element = await screen.findAllByText(/what is/i);
    expect(element.length).toBeGreaterThan(0); // check for its presence
    
    const element2 = await screen.findAllByText(/Knowledge/i);
    expect(element2.length).toBeGreaterThan(0);
  });
});
