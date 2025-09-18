# Frontend Workspace

This is a monorepo containing the react-pdf-highlighter library and the BloomIQ educational application.

## Structure

```
├── packages/
│   └── react-pdf-highlighter/    # React PDF highlighting library
└── apps/
    └── bloom-iq-demo/            # BloomIQ educational app
```

## Quick Start

### Development

```bash
# Install dependencies for all packages
npm install

# Start BloomIQ app (default)
npm run dev

# Start library development mode
npm run dev:library
```

### Building

```bash
# Build everything
npm run build

# Build library only
npm run build:library

# Build app only
npm run build:app
```

## Packages

### react-pdf-highlighter
React components for PDF annotation with highlighting capabilities.

### bloom-iq-demo
Educational application for analyzing PDFs using Bloom's Taxonomy and highlighting features.