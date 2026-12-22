<img src="assets/icon.svg" width="64" height="64" alt="">

# Yaani

Yaani ("in other words") explains the terms that cost people money, aloud and in their own language, then checks that they understood before they agree.

**Status:** scaffold only. No product code yet. Built for the Sarvam Year-End Hackathon, 25–30 December 2026.

## Setup

Needs Node 24.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev -w @yaani/web         # http://localhost:3000
npm run dev -w @yaani/demo-loan   # http://localhost:3001
npm run dev -w @yaani/demo-gym    # http://localhost:3002
```

## Layout

| Path | Purpose |
|---|---|
| `apps/yaani` | Landing page now; widget and API later |
| `apps/demo-loan`, `apps/demo-gym` | Fictional sample sites, on separate origins from Yaani |
| `packages/core` | Pure functions: money parsing, grading, quote matching |
| `docs` | Requirements, specification and prior art |
