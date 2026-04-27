# Carousel Studio Foundation

Fast-MVP foundation for a Canva-style carousel editor using Next.js, IMG.LY CE.SDK, and OpenAI.

## Setup

1. Install dependencies:
   - `npm install`
2. Copy envs:
   - `cp .env.example .env.local`
3. Add your CE.SDK and OpenAI keys in `.env.local`.
4. Start development:
   - `npm run dev`

## Routes

- `/` -> landing page
- `/studio` -> CE.SDK studio shell
- `/api/ai/copy` -> copy variants generation
- `/api/ai/layout` -> layout suggestions
- `/api/ai/theme` -> theme suggestions
- `/api/export?format=json` -> MVP metadata export

## Notes

- AI endpoints use `gpt-4.1-mini` with simple per-minute in-memory rate limits.
- Draft state is stored locally in browser localStorage.
- This repository is phase-1 scaffolding and intended to be extended with auth + cloud persistence later.
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
