# LE. Journal

A monochrome living archive built as a personal blog that feels closer to an interactive editorial artwork than a conventional template.

## Apps

- `apps/web`: Next.js, TypeScript, Tailwind CSS, Motion, lucide-react
- `apps/api`: Node.js, Fastify, TypeScript, Zod

## Run

```bash
pnpm install
pnpm dev:web
pnpm dev:api
```

Web: http://localhost:3000  
API: http://localhost:4000

LAN access is enabled by default:

```bash
pnpm dev:web
pnpm dev:api
```

Then open `http://YOUR_LAN_IP:3000` from another device on the same network. The web app will call the API at `http://YOUR_LAN_IP:4000`.

## Routes

- `/`: living archive home
- `/writing`: essays
- `/writing/[slug]`: article reader
- `/notes`: short notes
- `/archive`: timeline archive
- `/about`: personal index
- `/admin`: local content management console

Press `/` anywhere in the web app to open the full-screen command constellation.

## Article Blocks

Articles can mix paragraphs, responsive images, and author-provided resource links. The admin console edits the same `blocks` shape.

```ts
blocks: [
  { type: "paragraph", text: "..." },
  {
    type: "image",
    src: "/media/image.svg",
    alt: "Image description",
    caption: "Optional caption",
    width: 1400,
    height: 860
  },
  {
    type: "download",
    label: "Author resource",
    href: "https://example.com/resource.pdf",
    meta: "External PDF"
  }
]
```

Content edited through `/admin` is persisted by the Node API in `apps/api/data/entries.json`.

## API

- `GET /health`
- `GET /api/posts`
- `GET /api/posts/:slug`
- `GET /api/notes`
- `GET /api/archive`
- `GET /api/search?q=design`
- `GET /api/admin/entries`
- `POST /api/admin/entries`
- `PATCH /api/admin/entries/:id`
- `DELETE /api/admin/entries/:id`
