# PharmaScan

## Overview

PharmaScan is an Expo mobile app for pharmacy owners to scan bills, extract medicine data with AI-powered OCR, and maintain a complete medicine database.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (shared backend)
- **Mobile**: Expo (React Native) with Expo Router
- **AI OCR**: Anthropic Claude claude-sonnet-4-6 via Replit AI Integrations
- **Local storage**: AsyncStorage (medicine records, price alerts)
- **Security**: expo-secure-store for PIN storage

## App Architecture

### Mobile App (`artifacts/pharma-scan/`)
- **Dashboard** — overview, stats, quick scan, recent medicines
- **Scan Screen** — camera, gallery, PDF upload → AI OCR processing
- **Search** — search medicines by name
- **Medicine Profile** — full history, batches, rate history, distributors
- **Alerts** — price change notifications with old vs new rate
- **Settings** — PIN lock toggle, database stats, data management

### Context Providers
- `DatabaseContext` — AsyncStorage CRUD for medicine records, price alert detection
- `PinContext` — secure PIN lock using expo-secure-store
- `OcrContext` — sends images to backend `/api/ocr/extract`, returns extracted medicines

### Backend (`artifacts/api-server/`)
- `POST /api/ocr/extract` — Takes base64 image, sends to Claude Vision, returns structured medicine data

## Key Commands

- `pnpm --filter @workspace/pharma-scan run dev` — start Expo dev server
- `pnpm --filter @workspace/api-server run dev` — start API server

## Features

1. **AI OCR** — Claude Vision extracts medicine names, quantity, rate, batch no., expiry, distributor
2. **Medicine Portfolio** — Each medicine has full purchase history across distributors
3. **Price Change Alerts** — Automatically detected when new bill has different rate
4. **PIN Lock** — 4-digit PIN protection with secure storage
5. **Offline-first** — All data stored locally in AsyncStorage
6. **Search** — Search medicines by name with instant results
