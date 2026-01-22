# Deployment Guide

This Next.js application can be deployed to various platforms. Here are the recommended options:

## Option 1: Vercel (Recommended - Easiest for Next.js)

Vercel is made by the creators of Next.js and offers the best integration.

### Steps:

1. **Push your code to GitHub** (if not already):
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Deploy to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Sign up/login with GitHub
   - Click "New Project"
   - Import your repository
   - Add environment variable:
     - Name: `NEXT_PUBLIC_INSTANTDB_APP_ID`
     - Value: `61a3d541-de2d-423f-bf13-60a31a0612a8`
   - Click "Deploy"

3. **That's it!** Your app will be live in ~2 minutes.

---

## Option 2: Netlify

### Steps:

1. **Push your code to GitHub**

2. **Deploy to Netlify**:
   - Go to [netlify.com](https://netlify.com)
   - Sign up/login with GitHub
   - Click "Add new site" → "Import an existing project"
   - Select your repository
   - Configure build settings:
     - Build command: `npm run build`
     - Publish directory: `.next`
   - Add environment variable:
     - Key: `NEXT_PUBLIC_INSTANTDB_APP_ID`
     - Value: `61a3d541-de2d-423f-bf13-60a31a0612a8`
   - Click "Deploy site"

---

## Option 3: Railway

### Steps:

1. **Push your code to GitHub**

2. **Deploy to Railway**:
   - Go to [railway.app](https://railway.app)
   - Sign up/login with GitHub
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository
   - Add environment variable:
     - `NEXT_PUBLIC_INSTANTDB_APP_ID=61a3d541-de2d-423f-bf13-60a31a0612a8`
   - Railway will auto-detect Next.js and deploy

---

## Option 4: Docker (Self-hosted)

If you want to deploy to your own server or cloud provider:

### Create Dockerfile:

```dockerfile
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### Update next.config.ts:

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone', // Add this for Docker
}

export default nextConfig
```

### Build and run:

```bash
docker build -t meme-generator .
docker run -p 3000:3000 -e NEXT_PUBLIC_INSTANTDB_APP_ID=61a3d541-de2d-423f-bf13-60a31a0612a8 meme-generator
```

---

## Pre-deployment Checklist

- [ ] Create `.env.local` file locally with `NEXT_PUBLIC_INSTANTDB_APP_ID` (for local testing)
- [ ] Test the build locally: `npm run build && npm start`
- [ ] Ensure all environment variables are set on your deployment platform
- [ ] Verify InstantDB connection works
- [ ] Check that all assets are included
- [ ] Review `.gitignore` to ensure sensitive files aren't committed

### Local Build Test

Before deploying, test your build locally:

1. Create a `.env.local` file in the root directory:
   ```
   NEXT_PUBLIC_INSTANTDB_APP_ID=61a3d541-de2d-423f-bf13-60a31a0612a8
   ```

2. Run the build:
   ```bash
   npm run build
   npm start
   ```

3. Visit `http://localhost:3000` to verify everything works

---

## Environment Variables

Make sure to set this environment variable on your deployment platform:

- `NEXT_PUBLIC_INSTANTDB_APP_ID` - Your InstantDB app ID

---

## Notes

- **Vercel** is recommended for Next.js apps as it has the best integration
- All platforms support automatic deployments on git push
- Make sure your InstantDB app is configured to allow requests from your deployment domain
- For production, consider using a custom domain
