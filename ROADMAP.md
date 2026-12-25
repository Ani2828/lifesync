# LifeSync next-work roadmap

## Current foundation

- Supabase project and local environment are connected. The private `.env` stays outside the ZIP.
- Account signup, username friend requests, and accepted friendships use Supabase Auth and row-level security.
- Planner, health, money, library, journal, reminders, vision board, and Pinterest assignment data can sync after the user accepts the in-app cloud-sync prompt.
- Group activities and shared goals can be shared with accepted friends. Removing a friendship removes access to that person's shared plans.
- BookVerse has an explicit bookshelf-share handoff and a reading-progress preview in LifeSync.

## Phase 1 — Start and verify the connected app

1. Open `http://127.0.0.1:4173/` and create a LifeSync account. Confirm the email if Supabase asks.
2. Decide whether this browser's existing planner, health, finance, library, journal, reminder, vision-board, and Pinterest data should sync to this LifeSync Supabase project.
3. Use two LifeSync accounts to verify username lookup, incoming/outgoing requests, accept/decline, and friend removal.
4. Share a test activity and goal with accepted friends; verify check-ins from both accounts and access removal after unfriending.

## Phase 2 — Make cloud data dependable

1. Add reliable conflict handling for edits made on two devices, with clear last-synced status and retry behavior.
2. Move journal page images and other large attachments into private Supabase Storage with per-user access rules; keep text and metadata in the database.
3. Add export and recovery options before expanding cloud usage, and document how to remove an account and its data.
4. Add realtime updates for friend requests, shared plans, and goal streaks after the two-account flow is verified.

## Phase 3 — Finish the social experience

1. Let the creator choose specific friends for each activity or goal instead of only sharing with the full circle.
2. Add plan comments or lightweight reactions, reminder notices, and clear activity status while keeping every new item private by default.
3. Show who checked in and when, with one check-in per person per day if the goal is meant to track individual streaks.

## Phase 4 — Finish BookVerse and Pinterest connections

1. Verify the BookVerse “Share bookshelf” handoff, progress refresh, and finished-book counts against the user's BookVerse account.
2. Keep the share-based integration unless BookVerse exposes an authorized API; do not connect directly to its private database.
3. Add a Pinterest developer app ID and secret to the private `.env`, register the local callback, and test board selection and image-pin sync.
4. Save Pinterest board assignments through the opted-in LifeSync cloud data so they follow the user across devices.
5. For a hosted LifeSync release, register production OAuth callbacks and move Pinterest OAuth routes to secure server functions.

## Phase 5 — Polish the core modules

1. Recheck the reported plan and habit add/delete interactions on desktop and mobile.
2. Finish monthly and goal-based planner views, habit grids, and responsive progress charts.
3. Improve health summaries and charts with clear date ranges and editable check-ins.
4. Keep money OCR reviewable: show extracted transactions as drafts, let the user correct them, then save only confirmed entries.
5. Refine the library progress view, daily reminders, Pinterest-first scrapbook notes, drag-and-drop journal pages, and vision board.
6. Check empty, loading, error, and offline states across every module.

## Phase 6 — Release preparation

1. Review row-level security, account recovery, data retention, and privacy copy.
2. Test mobile layouts, keyboard access, contrast, and screen-reader labels.
3. Run a focused end-to-end pass for signup, sync opt-in, friends, shared plans, BookVerse, and Pinterest.
4. Set production environment variables and OAuth callback URLs without copying the local `.env` into a public build or repository.
5. Deploy only after the production data and account flows are verified.

## Phase 7 — Predefined Growing XP World Themes (Final Feature Milestone)

Each theme grows progressively as total XP increases (`task +10 XP`, `habit +15 XP`), works in light & dark mode, respects `prefers-reduced-motion`, and never loses progress on missed days.

1. **Lotus Garden (Default)** — lily pads, buds, blooming lotuses, and peaceful pond details expand with each XP level.
2. **Anime World** — original stylized anime-inspired character and world (no copyrighted characters) that evolves through stages as XP climbs (training ground → cozy village → sunlit shrine → floating cherry-blossom sky world).
3. **Car Garage** — a build bay where a car assembles part-by-part with XP increments (chassis → suspension & wheels → body shell → windows, headlights & spoiler → finished paint & glow). Every completed car parks permanently in the user's **Garage Storage**, incrementing their car collection count and unlocking the next car to build.
4. **Figma-ready SVG component system** — build clean, original vector icons, objects, and CSS/SVG hover animations matching the coral, mango, and turquoise tokens so every asset can be exported/edited directly in the LifeSync Figma file.

## Waiting on external setup

- Pinterest board sync needs a Pinterest developer app's client ID and client secret.
- BookVerse progress sync needs the user to approve “Share bookshelf” in BookVerse; direct database credentials are not part of the integration.
- Supabase email confirmation may need the user to open the confirmation email for a new LifeSync account.
- **Figma MCP Starter limit**: the file `LifeSync — Icons, Components & Growing Worlds` was created, but `use_figma` hit the Starter plan MCP tool call limit. Upgrading the plan or waiting for quota reset is required to author directly inside Figma via MCP.

