# Audio Transcription Dashboard

## Overview

This is a full-stack audio transcription application that allows users to upload audio files, process them through AI-powered transcription using Google's Gemini models, and manage the resulting transcripts. The application features a React frontend with a modern UI component library and an Express.js backend with PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state management with automatic polling for transcript status updates
- **UI Components**: shadcn/ui component library built on Radix UI primitives with Tailwind CSS styling
- **Rich Text Editing**: React Quill for transcript editing
- **Animations**: Framer Motion for smooth UI transitions
- **File Upload**: react-dropzone for drag-and-drop audio file uploads

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript compiled with tsx for development, esbuild for production builds
- **File Handling**: Multer for multipart form data (audio file uploads)
- **API Structure**: REST API with typed routes defined in `shared/routes.ts` using Zod schemas

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` defines all database tables
- **Tables**:
  - `transcripts`: Stores audio file metadata, transcription text, and processing status
  - `settings`: Application configuration including system prompts for AI transcription
  - `conversations` and `messages`: Chat functionality tables (from Replit AI integrations)

### AI Integration
- **Provider**: Google Gemini via Replit AI Integrations
- **Models Available**: 
  - `gemini-2.5-flash` for fast text processing
  - `gemini-2.5-pro` for advanced reasoning
  - `gemini-2.5-flash-image` for image generation
- **Configuration**: Uses environment variables `AI_INTEGRATIONS_GEMINI_API_KEY` and `AI_INTEGRATIONS_GEMINI_BASE_URL`
- **Markdown Conversion**: Python script (`scripts/md_to_html.py`) for converting AI-generated markdown to HTML

### Build System
- **Development**: Vite dev server with HMR for frontend, tsx for backend hot reloading
- **Production**: 
  - Frontend built with Vite to `dist/public`
  - Backend bundled with esbuild to `dist/index.cjs`
  - Selective dependency bundling to optimize cold start times

### Project Structure
```
├── client/src/          # React frontend
│   ├── components/      # UI components including shadcn/ui
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Page components
│   └── lib/             # Utilities and query client
├── server/              # Express backend
│   ├── replit_integrations/  # AI integration modules (chat, image, batch)
│   └── *.ts             # Server routes, storage, database
├── shared/              # Shared types and schemas
│   ├── schema.ts        # Drizzle database schema
│   └── routes.ts        # API route definitions with Zod validation
└── scripts/             # Build and utility scripts
```

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, configured via `DATABASE_URL` environment variable
- **Drizzle ORM**: Database migrations stored in `./migrations` directory
- **Schema Push**: Use `npm run db:push` to sync schema changes

### AI Services
- **Replit AI Integrations**: Provides Gemini API access without separate API keys
- **Environment Variables Required**:
  - `AI_INTEGRATIONS_GEMINI_API_KEY`
  - `AI_INTEGRATIONS_GEMINI_BASE_URL`

### Python Dependencies
- **markdown**: Python library used for converting AI-generated markdown to clean HTML
- Located in `scripts/md_to_html.py`, called via child process from Node.js

### Key NPM Packages
- **Frontend**: React, TanStack Query, shadcn/ui components, Framer Motion, react-dropzone, react-quill-new, date-fns
- **Backend**: Express, Drizzle ORM, Multer, @google/genai
- **Shared**: Zod for validation, drizzle-zod for schema generation