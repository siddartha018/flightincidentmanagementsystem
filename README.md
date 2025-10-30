## FIMS Frontend (Next.js)

Next.js app (app directory) for the FIMS RAG chat and case experience. Integrates with the backend API and Supabase storage.

### Tech Stack
- Next.js 15, React 19
- Tailwind CSS 4
- Supabase JS client
- LangChain clients (OpenAI, Groq)

### Prerequisites
- Node.js 18+ (recommend 20+)
- FIMS Backend running locally (default: `http://localhost:8000`)

### Install

```bash
npm install
```

### Environment

Create `frontend/.env.local` with:

```bash
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

These are used by `lib/api.ts` and `lib/supabase.ts`.

### Development

```bash
npm run dev
```

Visit `http://localhost:3000`.

### Build & Start

```bash
npm run build
npm start
```

### Notable Paths
- `app/case-chat` — chat UI per case, routes `case-chat/[id]`
- `app/components` and `components/ui` — UI components (Radix-based)
- `lib/api.ts` — backend API calls (uses `NEXT_PUBLIC_BACKEND_URL`)
- `lib/supabase.ts` — Supabase client setup

### Tips
- Ensure the backend CORS allows `http://localhost:3000` (it does by default).
- For PDF previews, `react-pdf` and `pdfjs-dist` are used; browser needs PDF workers.
