# CIHRS Audio Transcription

A simple, secure web app for transcribing audio files for CIHRS. Upload an audio file and receive a transcript with language, duration, and segment details.

## Features
- Password-protected access.
- Upload and transcribe audio files.
- Copy-ready transcript output.
- Usage limits and guidance built into the UI.
- Session-only API key override (YOUR API) without permanent storage.

## Tech Stack
- Next.js
- Cloudflare Workers (via OpenNext)
- Groq Whisper API

## Local Development
```bash
npm install
npm run dev
```

## Required Environment Variables
Set these in `.env.local`:
```
GROQ_API_KEY=...
APP_PASSWORD=...
MAX_FILE_SIZE_MB=25
```

## Deployment
Configured for Cloudflare Workers:
```bash
npm run deploy
```
