# Pixora - AI Image Generation Studio

A production-ready AI Image Generation Studio with a canvas-based workflow. Generate, iterate, and evolve images visually using a tree structure where each generation can branch into multiple variations.

## Features

- **Canvas-Based Workflow**: Visual tree structure for organizing image generations
- **AI Image Generation**: Powered by OpenRouter (bytedance-seed/seedream-4.5 model)
- **Evolution System**: Select any node and generate variations that branch off
- **Multiple Resolutions**: Support for 1:1, 16:9, 9:16, 4:3, and 3:4 aspect ratios
- **Auto-Layout**: Automatic dagre-based tree layout
- **Real-time Sync**: Convex-powered real-time database
- **Authentication**: Clerk-based user management
- **Keyboard Shortcuts**: Efficient workflow with hotkeys

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Runtime**: Bun
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui
- **Animations**: Framer Motion
- **Database**: Convex
- **Auth**: Clerk
- **AI Provider**: OpenRouter
- **Canvas**: React Flow (@xyflow/react)
- **State Management**: Zustand
- **Auto-layout**: dagre

## Prerequisites

- [Bun](https://bun.sh) (v1.0 or later)
- [Convex Account](https://convex.dev)
- [Clerk Account](https://clerk.com)
- [OpenRouter API Key](https://openrouter.ai)

## Getting Started

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd pixora
bun install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the project root:

```env
# Convex
CONVEX_DEPLOYMENT=dev:your-deployment-name
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# OpenRouter
OPENROUTER_API_KEY=sk-or-v1-...
```

### 3. Set Up Convex

Initialize Convex and push the schema:

```bash
bunx convex dev
```

This will:
- Link to your Convex project (or create a new one)
- Deploy the database schema and functions
- Start watching for changes

### 4. Configure Convex Environment Variables

In the [Convex Dashboard](https://dashboard.convex.dev), add these environment variables:

| Variable | Description |
|----------|-------------|
| `CLERK_JWT_ISSUER_DOMAIN` | Your Clerk issuer domain (e.g., `https://relevant-sponge-1.clerk.accounts.dev`) |
| `CLERK_WEBHOOK_SECRET` | Webhook secret from Clerk (see step 5) |
| `OPENROUTER_API_KEY` | Your OpenRouter API key |

### 5. Set Up Clerk Webhook

1. Go to [Clerk Dashboard](https://dashboard.clerk.com) → Webhooks
2. Create a new webhook endpoint:
   - **URL**: `https://<your-convex-deployment>.convex.site/clerk-users-webhook`
   - **Events**: Select `user.created` and `user.updated`
3. Copy the **Signing Secret** and add it to Convex as `CLERK_WEBHOOK_SECRET`

To find your Convex site URL:
```bash
bunx convex dashboard
```
Then navigate to Settings → URL & Deploy Key

### 6. Run the Development Server

In two separate terminals:

**Terminal 1 - Convex:**
```bash
bunx convex dev
```

**Terminal 2 - Next.js:**
```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Enter` | Generate image (when prompt panel is open) |
| `N` | Start new generation (opens prompt panel) |
| `Escape` | Close prompt panel / Deselect node |
| `Delete/Backspace` | Delete selected node |
| `Ctrl/Cmd + 0` | Fit view to canvas |

## Project Structure

```
pixora/
├── app/
│   ├── layout.tsx              # Root layout with providers
│   ├── page.tsx                # Landing page
│   ├── sign-in/                # Clerk sign-in page
│   ├── sign-up/                # Clerk sign-up page
│   └── studio/
│       ├── layout.tsx          # Studio layout with sidebar
│       ├── page.tsx            # Redirect logic
│       └── [canvasId]/page.tsx # Canvas workspace
├── components/
│   ├── canvas/                 # React Flow components
│   ├── generation/             # Prompt panel
│   ├── landing/                # Landing page sections
│   ├── providers/              # App providers
│   ├── studio/                 # Studio UI components
│   └── ui/                     # shadcn/ui components
├── convex/
│   ├── schema.ts               # Database schema
│   ├── users.ts                # User operations
│   ├── canvases.ts             # Canvas CRUD
│   ├── nodes.ts                # Node CRUD
│   ├── generation.ts           # OpenRouter action
│   └── http.ts                 # Clerk webhook handler
├── hooks/                      # Custom React hooks
├── lib/                        # Utilities and constants
├── stores/                     # Zustand stores
└── types/                      # TypeScript types
```

## Database Schema

### Users
- `clerkId`: Clerk user identifier
- `email`: User email
- `name`: Display name
- `imageUrl`: Profile picture

### Canvases
- `userId`: Owner reference
- `title`: Canvas name
- `createdAt`: Creation timestamp
- `updatedAt`: Last modified timestamp

### Nodes
- `canvasId`: Parent canvas reference
- `parentId`: Parent node (for tree structure)
- `prompt`: Generation prompt
- `imageUrl`: Generated image URL
- `status`: `pending` | `generating` | `completed` | `failed`
- `resolution`: Image dimensions
- `position`: Canvas coordinates

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel project settings
4. Deploy

### Deploy Convex to Production

```bash
bunx convex deploy
```

Remember to update your Clerk webhook URL to the production Convex site URL.

## Troubleshooting

### "User not found" error
Ensure the Clerk webhook is properly configured and the `CLERK_WEBHOOK_SECRET` is set in Convex.

### Images not loading
Check that `convex.cloud` and `img.clerk.com` are in your `next.config.ts` image domains.

### Generation fails
Verify your `OPENROUTER_API_KEY` is valid and has credits.

## License

MIT

---

Built with Bun, Next.js, Convex, and Clerk.
