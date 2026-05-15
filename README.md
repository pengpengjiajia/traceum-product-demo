# Traceum

![Traceum icon](assets/traceum-icon.png)

Traceum is an Android MVP for personal memory, reflection, and action planning. It explores one product question:

> How can a person turn fragmented thoughts, objects, goals, and daily actions into a connected system that can be reviewed and acted on?

This repository is a public product demo package. It intentionally does not include source code. The goal is to present the product concept, interaction structure, and installable Android build.

## Download

- Android APK: see [GitHub Releases](https://github.com/pengpengjiajia/traceum-product-demo/releases/latest)
- Temporary EAS build page: https://expo.dev/accounts/changxuan/projects/memory-warehouse/builds/96799275-9893-4fe2-ad1a-7a5fd907c425

Current build:

| Field | Value |
| --- | --- |
| Version | v0.1.0 MVP |
| Platform | Android |
| Build profile | production-apk |
| Channel | production |
| Version code | 12 |
| Build date | 2026-05-15 |
| APK checksum | `02ed1752f00b354bdef194d5ece333d96e1b025604ec2674a605db7cdf3cdf64` |

## Product Positioning

Traceum is built for people whose records are scattered across notes, tasks, items, goals, and reflections. Instead of treating these as separate lists, Traceum turns them into a connected personal system:

- thoughts become reusable materials
- goals and projects become long-term directions
- actions become concrete present-tense movement
- items and entities become part of memory and context
- review turns past records into visible structure

The product is not only a note-taking app. It is closer to a personal operating layer for "recording, relating, acting, and reviewing".

## Core Modules

| Module | What it does |
| --- | --- |
| Thought and whiteboard | Capture thoughts, place cards on a spatial canvas, and organize fragmented materials visually. |
| Relationship graph | Show links between thoughts, goals, projects, actions, and entities as a graph. |
| Planning and actions | Convert long-term direction into projects, actions, and current focus. |
| Entity warehouse | Manage important objects/entities and connect them with notes and relationships. |
| Review | Revisit historical records and understand how attention, action, and memory changed over time. |

## My Role

This project was designed and driven as a product work sample:

- defined the target user and core product problem
- designed the information architecture across thoughts, entities, goals, actions, and review
- iterated on mobile interaction patterns such as whiteboard gestures, graph zooming, and current-action flows
- coordinated Android production APK builds through Expo/EAS
- used product reasoning and repeated device feedback to refine the MVP

## Current Scope

This build is an MVP/demo package for product discussion and internship portfolio review. It is suitable for:

- installing and experiencing the Android product flow
- evaluating product thinking, feature structure, and interaction direction
- discussing future product manager internship fit

It is not presented as a fully commercial release. Some interaction details and performance edges may continue to evolve.

## Repository Contents

```text
.
├── README.md
├── assets/
│   └── traceum-icon.png
├── docs/
│   ├── product-brief.md
│   └── release-notes-v0.1.0.md
└── release-assets/
    └── Traceum-v0.1.0-android-production.apk  # local only, uploaded to GitHub Release
```

## Privacy and Source Code

This public repository does not include the application source code, private engineering notes, local build configuration, or development history. The APK is provided only as an installable demo artifact.
