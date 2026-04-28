export type PostStatus = "draft" | "published";
export type PostType = "writing" | "note";

export type ContentBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "image";
      src: string;
      alt: string;
      caption?: string;
      width: number;
      height: number;
    }
  | {
      type: "download";
      label: string;
      href: string;
      meta?: string;
    };

export type Entry = {
  id: string;
  type: PostType;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  blocks?: ContentBlock[];
  tags: string[];
  date: string;
  readTime: string;
  status: PostStatus;
  coordinate: { x: number; y: number };
};

export const entries: Entry[] = [
  {
    id: "p_001",
    type: "writing",
    title: "关于复杂系统的一点观察",
    slug: "a-note-on-complex-systems",
    excerpt: "复杂不是混乱，而是许多微小约束在时间里互相留下的痕迹。",
    content:
      "复杂系统最迷人的地方，是它很少以中心化的方式表达自己。它更像一片被长期使用的街区：路径、磨损、沉默的规则和偶然的捷径共同形成秩序。\n\n设计一个系统时，我越来越不相信宏大的抽象。真正可靠的结构，往往来自对边界的耐心处理。哪里允许变化，哪里必须保持稳定，哪里该暴露，哪里该隐藏。\n\n当一个系统开始变得安静，用户不再意识到它的存在，它就接近了某种成熟。不是因为它简单，而是因为它把复杂性安放在了正确的位置。",
    blocks: [
      {
        type: "paragraph",
        text: "复杂系统最迷人的地方，是它很少以中心化的方式表达自己。它更像一片被长期使用的街区：路径、磨损、沉默的规则和偶然的捷径共同形成秩序。"
      },
      {
        type: "image",
        src: "/media/complex-system-map.svg",
        alt: "复杂系统关系图",
        caption: "一张关系图，像一座在时间里慢慢长出来的街区。",
        width: 1400,
        height: 860
      },
      {
        type: "paragraph",
        text: "设计一个系统时，我越来越不相信宏大的抽象。真正可靠的结构，往往来自对边界的耐心处理。哪里允许变化，哪里必须保持稳定，哪里该暴露，哪里该隐藏。"
      },
      {
        type: "download",
        label: "结构笔记",
        href: "/downloads/complex-system-notes.md",
        meta: "Markdown / 2 KB"
      },
      {
        type: "paragraph",
        text: "当一个系统开始变得安静，用户不再意识到它的存在，它就接近了某种成熟。不是因为它简单，而是因为它把复杂性安放在了正确的位置。"
      }
    ],
    tags: ["Systems", "Design", "Engineering"],
    date: "2026-04-28",
    readTime: "06 min",
    status: "published",
    coordinate: { x: 12, y: 58 }
  },
  {
    id: "p_002",
    type: "writing",
    title: "设计不是装饰，是约束",
    slug: "design-is-constraint",
    excerpt: "好的界面并不急着表达自己，它先决定什么不该出现。",
    content:
      "设计最困难的部分，常常不是创造，而是拒绝。拒绝多余的颜色，拒绝过度解释，拒绝把每一个功能都推到用户眼前。\n\n约束让作品拥有性格。黑白配色并不意味着贫乏，它意味着所有注意力都会回到比例、节奏、字体、间距和交互反馈。\n\n当界面只剩下必要的部分，任何一个像素的犹豫都会被看见。这正是极简设计残酷也迷人的地方。",
    tags: ["Interface", "Typography"],
    date: "2026-04-12",
    readTime: "04 min",
    status: "published",
    coordinate: { x: 61, y: 42 }
  },
  {
    id: "p_003",
    type: "writing",
    title: "我如何整理一个长期项目",
    slug: "organizing-a-long-project",
    excerpt: "长期项目需要的不是热情，而是一套允许热情暂时消失的结构。",
    content:
      "一个长期项目最危险的阶段，不是开始，而是中段。最初的兴奋已经褪去，最终的结果还看不见，留下的只有日常维护的重量。\n\n我会把长期项目拆成三个层次：可交付的结果、可复用的系统、可恢复的上下文。前两个决定效率，最后一个决定能否重新进入。\n\n好的笔记、清晰的边界、稳定的命名，这些看起来不激动人心的东西，最终会成为项目继续活下去的基础设施。",
    tags: ["Process", "Notes"],
    date: "2025-11-20",
    readTime: "05 min",
    status: "published",
    coordinate: { x: 38, y: 72 }
  },
  {
    id: "n_001",
    type: "note",
    title: "界面应该像一间安静的房间",
    slug: "interface-as-quiet-room",
    excerpt: "让人愿意停留，比让人立刻惊叹更难。",
    content: "界面应该像一间安静的房间。光线、动线、声音和物件的位置都不抢戏，但它们共同决定了人是否愿意停留。",
    tags: ["Note"],
    date: "2026-03-18",
    readTime: "01 min",
    status: "published",
    coordinate: { x: 77, y: 63 }
  }
];

export const publishedEntries = entries.filter((entry) => entry.status === "published");
export const writings = publishedEntries.filter((entry) => entry.type === "writing");
export const notes = publishedEntries.filter((entry) => entry.type === "note");
