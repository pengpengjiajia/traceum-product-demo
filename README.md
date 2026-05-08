# Traceum

**Your life leaves traces. This app helps you see them.**

[中文说明](./docs/README_CN.md)

<!-- TODO: Add screenshot or GIF here -->

---

## The Problem

You take thousands of photos, but three years later you can't remember the story behind any of them.

You set goals in notes, calendars, and your head — but as things pile up, the direction gets blurry.

You buy things, use them, forget about them. The receipt is still there, but the relationship faded long ago.

Your ideas are scattered across apps. A thought from three months ago and one from today might be deeply connected — but they'll never meet.

The real problem isn't that your tools aren't good enough. It's that **no tool sees the whole picture**.

---

## What Traceum Does

Everything worth recording in your life falls into three categories: the **things** you own, the **thoughts** in your head, and the **path** you're walking.

Traceum puts all three in the same space. Every record has a time dimension — it's not a one-time entry but something you can keep updating, tracking changes, and watching evolve. Every record can connect to any other — a thought mentions an entity, an entity spawns an action, an action points toward a long-term goal.

You just record naturally. Connections grow on their own. A personal graph emerges over time.

**No tool before this could do all three at once: capture everything, give it time depth, and let it all see each other.**

---

## What You See Over Time

Traceum has three layers of depth:

- **Now** — What to do today. What you're focused on. The thought that just surfaced.
- **Direction** — Zoom out. See the project behind the action, the goal behind the project.
- **Review** — Zoom out further. Six museums reflect your life across time:

| Museum | What it asks |
|--------|-------------|
| Focus | Where did my time go? |
| Photos | What did I see? |
| Thoughts | Which ideas kept growing? |
| Plans | What did I set aside? |
| Entity Value | What do I own — and is it worth it? |
| Old Things | What left me, and what did it teach? |

These museums don't judge. They just wait until you're ready to look.

---

## Privacy

Your data stays on your device. That's it.

- No server. No account. No cloud.
- No ads. No tracking. No algorithm deciding what matters.
- Export and sharing are always your choice.

---

## Philosophy

Most people's "beliefs" are actually borrowed — absorbed from culture, media, and algorithms. Most people's "stories" are templates. Traceum exists because we think **the most important thing you can build is your own**.

Every entity, thought, action, and photo you record is a fragment of your personal symbol system. As fragments accumulate, connect, and surface in review — they weave into a story that is uniquely yours.

> Traceum doesn't tell you how to live. It helps you see how you're living.
>
> In chaos, life finds its path.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native (Expo) |
| Desktop | Tauri |
| Database | SQLite (local) |
| Navigation | React Navigation |

## Development

```bash
# Install dependencies
npm install

# Start dev server
npx expo start

# iOS
npx expo run:ios

# Android
npx expo run:android
```

## Project Structure

```
src/
├── features/
│   ├── Schedule/     # Planning, focus, action timeline
│   ├── Thought/      # Thought editor, thought home
│   ├── Warehouse/    # Entity system, museum
│   └── Profile/      # Review, data center
├── shared/
│   ├── database/     # SQLite core + domain services
│   ├── components/   # Shared UI
│   └── theme/        # Design tokens
└── navigation/
```

## Links

- [Product Story (中文)](./docs/product/product_story.md)
- [Promotion Plan (中文)](./docs/product/promotion_plan.md)

## License

TBD
