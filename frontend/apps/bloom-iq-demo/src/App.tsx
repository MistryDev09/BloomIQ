import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Home, Analytics, PdfHighlighterApp } from './pages';
import './styles/pages/home.css';


export function App(): JSX.Element {
  return (
    <Router basename="/react-pdf-highlighter">
      <Routes>
        <Route path="/" element={<Home/>} />
        <Route path="/PdfHighlighterApp" element={<PdfHighlighterApp />} />
        <Route path="/Analytics" element={<Analytics />} />
      </Routes>
    </Router>
  );
}