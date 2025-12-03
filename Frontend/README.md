# React + Vite + Tailwind CSS

This project is a modern React application built with Vite and styled with Tailwind CSS.

## Features

- ⚡ **Vite** - Fast build tool and dev server
- ⚛️ **React** - Modern React with hooks
- 🎨 **Tailwind CSS** - Utility-first CSS framework
- 🔥 **Hot Module Replacement (HMR)** - Instant updates during development

## Getting Started

### Prerequisites

- Node.js (version 20.19+ or 22.12+ recommended)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
src/
├── assets/          # Static assets
├── App.jsx         # Main App component
├── main.jsx        # Application entry point
└── index.css       # Global styles with Tailwind directives
```

## Tailwind CSS

This project is configured with Tailwind CSS for utility-first styling. The configuration is in `tailwind.config.js` and includes:

- Content paths for purging unused styles
- Custom theme extensions (if needed)
- PostCSS configuration for processing

## Development

The project uses standard Vite configuration with React plugin. Tailwind CSS is configured to scan all JS/JSX files in the `src` directory for class names.
