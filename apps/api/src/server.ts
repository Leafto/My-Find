import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import cors from "@fastify/cors";
import Fastify from "fastify";
import { z } from "zod";
import { type ContentBlock, type Entry } from "./content.js";
import { publicEntries, readEntries, sortEntries, writeEntries } from "./store.js";

const envCandidates = [".env.local", ".env"];
for (const candidate of envCandidates) {
  const filepath = resolve(process.cwd(), candidate);
  if (existsSync(filepath)) {
    loadEnvFile(filepath);
  }
}

const app = Fastify({
  logger: true
});

await app.register(cors, {
  origin: true,
  credentials: true
});

const querySchema = z.object({
  q: z.string().optional().default("")
});

const aiQuerySchema = z.object({
  query: z.string().min(1),
  mode: z.enum(["search", "analysis", "recommend"]).default("analysis")
});

function verifyAdmin(request: { headers: { authorization?: string } }): boolean {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return false;
  }

  const expectedUser = process.env.ADMIN_USER;
  const expectedPass = process.env.ADMIN_PASS;
  if (!expectedUser || !expectedPass) {
    return false;
  }

  try {
    const encoded = authHeader.slice(6);
    if (!encoded) return false;
    
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 2) return false;
    
    const [user, pass] = parts;
    return user === expectedUser && pass === expectedPass;
  } catch (error) {
    // 如果在解码过程中出现任何错误，返回false
    return false;
  }
}

const blockSchema: z.ZodType<ContentBlock> = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("paragraph"),
    text: z.string().min(1)
  }),
  z.object({
    type: z.literal("image"),
    src: z.string().min(1),
    alt: z.string().min(1),
    caption: z.string().optional(),
    width: z.number().int().positive(),
    height: z.number().int().positive()
  }),
  z.object({
    type: z.literal("download"),
    label: z.string().min(1),
    href: z.string().min(1),
    meta: z.string().optional()
  })
]);

const entryInputSchema = z.object({
  type: z.enum(["writing", "note"]),
  title: z.string().min(1),
  slug: z.string().min(1),
  excerpt: z.string().min(1),
  content: z.string().default(""),
  blocks: z.array(blockSchema).optional(),
  tags: z.array(z.string()).default([]),
  date: z.string().min(1),
  readTime: z.string().default("03 min"),
  status: z.enum(["draft", "published"]).default("draft"),
  coordinate: z
    .object({
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100)
    })
    .default({ x: 40, y: 54 })
});

function searchableText(entry: Entry) {
  const blockText =
    entry.blocks
      ?.map((block) => {
        if (block.type === "paragraph") return block.text;
        if (block.type === "image") return [block.alt, block.caption].filter(Boolean).join(" ");
        return [block.label, block.meta, block.href].filter(Boolean).join(" ");
      })
      .join(" ") ?? "";

  return [entry.title, entry.excerpt, entry.tags.join(" "), entry.content, blockText]
    .join(" ")
    .toLowerCase();
}

function findRelatedEntries(entries: Entry[], query: string, limit = 4) {
  const needle = query.trim().toLowerCase();
  return sortEntries(entries)
    .map((entry) => {
      const text = searchableText(entry);
      const score =
        (text.includes(needle) ? 5 : 0) +
        entry.tags.filter((tag) => needle.includes(tag.toLowerCase()) || tag.toLowerCase().includes(needle))
          .length;
      return { entry, score };
    })
    .filter((item) => item.score > 0 || needle.split(/\s+/).some((part) => searchableText(item.entry).includes(part)))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.entry);
}

function fallbackAiReply(query: string, related: Entry[], mode: "search" | "analysis" | "recommend") {
  if (!related.length) {
    return "I could not find a close match in the current site content yet. Try a more specific phrase, a tag, or the title of a piece.";
  }

  if (mode === "recommend") {
    return `Start with "${related[0].title}" and then move to ${related
      .slice(1)
      .map((entry) => `"${entry.title}"`)
      .join(", ")}. They seem closest to "${query}" in tone or subject.`;
  }

  if (mode === "search") {
    return `I found ${related.length} relevant pieces for "${query}". The closest match is "${related[0].title}", and the rest extend the same thread from different angles.`;
  }

  return `Based on the site content, "${query}" connects most strongly with "${related[0].title}". ${related
    .slice(1, 3)
    .map((entry) => `"${entry.title}"`)
    .join(" and ")} also look relevant if you want a broader reading path.`;
}

async function deepSeekReply(query: string, related: Entry[], mode: "search" | "analysis" | "recommend") {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const baseUrl = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
  const model = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";

  if (!apiKey) {
    return null;
  }

  const context = related
    .map(
      (entry) =>
        `Title: ${entry.title}\nDate: ${entry.date}\nTags: ${entry.tags.join(", ")}\nExcerpt: ${entry.excerpt}\nContent: ${entry.content}`
    )
    .join("\n\n---\n\n");

  const system =
    "You are an editorial assistant for a personal website. Answer in concise, natural English. Use only the provided site content. If the answer is uncertain, say so plainly. When useful, recommend related pieces by title.";

  const user = `Mode: ${mode}\nQuestion: ${query}\n\nSite content:\n${context}`;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`DeepSeek request failed with ${response.status}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return payload.choices?.[0]?.message?.content?.trim() ?? null;
}

function createId(type: Entry["type"]) {
  return `${type === "writing" ? "p" : "n"}_${Date.now().toString(36)}`;
}

app.get("/health", async () => ({
  ok: true,
  service: "monochrome-living-archive-api"
}));

app.get("/api/posts", async () => {
  const entries = publicEntries(await readEntries());
  return sortEntries(entries.filter((entry) => entry.type === "writing"));
});

app.get("/api/posts/:slug", async (request, reply) => {
  const { slug } = z.object({ slug: z.string() }).parse(request.params);
  const entries = publicEntries(await readEntries());
  const post = entries.find((item) => item.type === "writing" && item.slug === slug);

  if (!post) {
    return reply.code(404).send({ error: "Post not found" });
  }

  return post;
});

app.get("/api/notes", async () => {
  const entries = publicEntries(await readEntries());
  return sortEntries(entries.filter((entry) => entry.type === "note"));
});

app.get("/api/entries", async () => {
  return sortEntries(publicEntries(await readEntries()));
});

app.get("/api/search", async (request) => {
  const { q } = querySchema.parse(request.query);
  const needle = q.trim().toLowerCase();
  const entries = publicEntries(await readEntries());

  if (!needle) {
    return sortEntries(entries);
  }

  return sortEntries(entries.filter((entry) => searchableText(entry).includes(needle)));
});

app.get("/api/archive", async () => {
  return sortEntries(publicEntries(await readEntries())).reduce<Record<string, Entry[]>>(
    (archive, entry) => {
      const year = new Date(entry.date).getFullYear().toString();
      archive[year] ??= [];
      archive[year].push(entry);
      return archive;
    },
    {}
  );
});

app.post("/api/ai/query", async (request) => {
  const { query, mode } = aiQuerySchema.parse(request.body);
  const entries = publicEntries(await readEntries());
  const related = findRelatedEntries(entries, query);
  const contextEntries = related.length ? related : sortEntries(entries).slice(0, 6);

  let answer = fallbackAiReply(query, related, mode);

  try {
    const remote = await deepSeekReply(query, contextEntries, mode);
    if (remote) {
      answer = remote;
    }
  } catch {
    // Fall back silently so the local assistant still works without DeepSeek.
  }

  return {
    answer,
    related: related.map((entry) => ({
      title: entry.title,
      slug: entry.slug,
      type: entry.type,
      excerpt: entry.excerpt,
      date: entry.date,
      tags: entry.tags
    }))
  };
});

app.get("/api/admin/entries", async (request) => {
  if (!verifyAdmin(request)) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  return sortEntries(await readEntries());
});

app.post("/api/admin/entries", async (request, reply) => {
  if (!verifyAdmin(request)) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  const input = entryInputSchema.parse(request.body);
  const entries = await readEntries();

  if (entries.some((entry) => entry.slug === input.slug)) {
    return reply.code(409).send({ error: "Slug already exists" });
  }

  const entry: Entry = {
    id: createId(input.type),
    ...input
  };
  await writeEntries([entry, ...entries]);
  return reply.code(201).send(entry);
});

app.patch("/api/admin/entries/:id", async (request, reply) => {
  if (!verifyAdmin(request)) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  const { id } = z.object({ id: z.string() }).parse(request.params);
  const input = entryInputSchema.partial().parse(request.body);
  const entries = await readEntries();
  const current = entries.find((entry) => entry.id === id);

  if (!current) {
    return reply.code(404).send({ error: "Entry not found" });
  }

  if (input.slug && entries.some((entry) => entry.id !== id && entry.slug === input.slug)) {
    return reply.code(409).send({ error: "Slug already exists" });
  }

  const updated = entries.map((entry) => (entry.id === id ? { ...entry, ...input } : entry));
  await writeEntries(updated);
  return updated.find((entry) => entry.id === id);
});

app.delete("/api/admin/entries/:id", async (request, reply) => {
  if (!verifyAdmin(request)) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  const { id } = z.object({ id: z.string() }).parse(request.params);
  const entries = await readEntries();
  const nextEntries = entries.filter((entry) => entry.id !== id);

  if (nextEntries.length === entries.length) {
    return reply.code(404).send({ error: "Entry not found" });
  }

  await writeEntries(nextEntries);
  return { ok: true };
});

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";

await app.listen({ port, host });
