# RoboSim — Browser-based Robot Arm Simulator

> A free, interactive robot arm simulator running entirely in the browser. Built with Three.js and Next.js by a Robotics & Mechatronics Engineer.

🔗 **Live Demo:** https://robosim-bd.vercel.app/landing

---

## What is RoboSim?

RoboSim lets you control robot arms in 3D, visualize forward and inverse kinematics, plan trajectories, run benchmarks, and learn robotics through a 10-lesson curriculum — all inside your browser with zero installation.

---

## Features

### 3D Simulation
- Live 3D robot arm rendering with orbit/zoom/pan camera (Three.js)
- 3 built-in robots: **UR5 (6-DOF)**, **SCARA (4-DOF)**, **3-DOF Planar**
- **URDF import** — drag-and-drop `.urdf`/`.xml`, parses revolute/prismatic/continuous joints with per-joint limit preview
- Per-joint sliders with color-coded ranges, live degree readouts, and reset-to-home
- **Multi-robot mode** — up to 5 arm instances in one scene with per-instance colors and offsets
- DH coordinate-frame visualizer, workspace point-cloud preview, IK target marker, and ghost arms for alternate IK solutions

### Kinematics & Analysis
- **Forward kinematics** — live end-effector position (X/Y/Z) and orientation (roll/pitch/yaw)
- **Inverse kinematics** — Damped Least Squares solver with animated convergence, iteration/error stats, and up to **5 simultaneous ghost-arm solutions**
- **DH parameter editor** — inline-edit a, d, α, θ₀ with validation, reset, and JSON export
- **Jacobian panel** — live 3×n matrix, manipulability, condition number, and rank metrics
- **Singularity detection** — wrist/elbow/shoulder classification with an auto-avoidance toggle
- **Orientation panel** — Euler angles, quaternions, axis-angle, rotation matrix, and gimbal-lock warnings

### Motion & Dynamics
- **Trajectory planner** — waypoints with 4 motion profiles (min-jerk, trapezoidal, cubic, linear) and 0.25×–4× playback
- **Pick & place sequencer** — 8-step automated approach→grip→place sequence with run/pause/stop controls
- **Gripper control** with object follow between pick and place markers
- **Dynamics panel + live graphs** — per-joint torque, velocity, acceleration vs hardware limits with power readout and limit-violation badges
- **Collision detection** — self/ground/workspace collisions with severity levels driving live link coloring
- **Performance monitor** — cycle-time stats, motion smoothness score, per-joint utilization

### Sensors & Export
- **Sensor simulation** — proximity (multi-target), force/torque (Jᵀ-derived with overload warning), and quadrature encoders (resolution + noise)
- **Data recording** — capture joint angles, EE poses, and dynamics to **CSV export**
- **Python bridge** — generate `.py` scripts, Jupyter notebooks, and IEEE-ready matplotlib figures from recorded sessions
- **ROS2 bridge** — generate publisher node, launch file, minimal URDF, and JointState snapshots with live message preview
- **Workspace comparison** — Monte Carlo sampling per robot with reach/volume stats and **PLY export** (MeshLab/CloudCompare ready)
- **Benchmark suite** — IK, workspace, smoothness, and manipulability benchmarks with configurable sample counts and **JSON report export**

### Learning
- **10-lesson tutorial curriculum** (Coordinate Frames → DH → FK → IK → Workspace → Singularities → Trajectory → Dynamics → Sensors → Capstone robot design) with prerequisite-locked unlocking, server-graded quizzes + hands-on tasks, and per-lesson scores
- **Interactive in-simulator spotlight tours** (FK, IK, Singularities) with step validation
- **Theory reference** — searchable KaTeX formula cards that auto-expand based on the open panel
- **Skill challenges** — 5 repeatable challenges with live progress, streaks, and scores
- **PDF completion certificate** (`/api/certificate`) when all 10 tutorials are passed

### Accounts, Membership & Payments
- PostgreSQL-backed auth: **signup, login, logout, forgot/reset password** with email verification, hashed passwords, revocable sessions, and persistent rate limits
- Three roles: **normal (free)**, **premium**, **admin** — enforced in middleware, pages, and server actions
- Free tier: 45-minute simulation sessions with a 6-hour cooldown (cooldown enforced in middleware)
- Premium tier: unlimited sessions with heartbeat tracking, usage stats, benchmark history, and research data export
- **bKash manual payment flow** — transaction ID submission with global duplicate-TXN anti-fraud check → admin approval → 30-day membership (renewals stack on current expiry)
- Membership **auto-downgrade on expiry** (middleware + dashboard + server action) with `?expired=true` banners and a **cron job that emails a 3-day expiry warning**

### Dashboards
- **Free dashboard** — profile, session start/continue/cooldown states, tutorial progress, session history, upgrade CTA
- **Premium dashboard** — usage stats, tutorial achievements, research export, benchmark history, payment history
- **Admin dashboard** — user management (role changes), active session monitoring, payment approval/rejection, review moderation, feedback inbox, announcement composer (bulk email by audience), and analytics charts (sessions/day, role distribution, tutorial completion, avg duration, revenue)

### Public Site
- Landing page with 3D hero, feature grid, pricing, benchmark showcase, tutorial previews
- **Reviews** — 1–5★ submission with admin moderation before public display
- **Feedback** — bug/feature/general submissions with rate limiting
- SEO: `robots.txt`, `sitemap.xml`, Open Graph/Twitter metadata

### UI
- Dark / light mode, responsive mobile navbar, keyboard shortcut per panel, session timer badge

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| 3D Engine | Three.js |
| Styling | Tailwind CSS 4, shadcn/ui, Radix UI, Framer Motion |
| Auth / DB | Neon PostgreSQL (`@neondatabase/serverless`), server-side session authentication |
| Math | math.js, KaTeX |
| Charts / PDF | Recharts, `@react-pdf/renderer` |
| Email | Resend |
| Deployment | Vercel (with cron for expiry warnings) |

---

## Branch Strategy

| Branch | Purpose |
| --- | --- |
| `main` | Production only — deployed to Vercel |
| `development` | Stable integration branch |
| `feat/xxx` | Feature branches — all daily work happens here |

---

## Local Development

```bash
git clone https://github.com/ShafinRME/robosim.git
cd robosim
npm install
npm run dev
```

Use Node.js 22.14 or newer. Copy `.env.example` to `.env.local`, then set both Neon connection strings and the existing Resend email settings. `APP_URL` must be your public HTTPS origin in production; for local development it defaults to `http://localhost:3001`.

```bash
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The migration creates a fresh application schema. It does not copy Supabase users or data, and refuses to overwrite existing application tables without migration history. The migration and seed scripts can be rerun: the migration verifies its checksum, and the seed preserves existing account passwords and membership dates.

The seed creates `admin@robosim.local`, `normal@robosim.local`, and `premium@robosim.local`. Random passwords are saved to `.seed-accounts.local.json`, which is git-ignored. All three seed accounts are verified. The premium account gets a 30-day membership. These `.local` accounts are for testing; they cannot receive email.

All database access stays on the server. Regular queries are scoped to the authenticated user by `src/lib/db/query.ts`; privileged admin operations require a fresh database-backed admin check. No database URLs or privileged database clients are exposed to the browser. Passwords use salted scrypt hashes. Random session and verification/reset tokens are stored only as SHA-256 hashes. Password resets revoke existing sessions.

Signup verification and password resets use Resend. Set `RESEND_API_KEY` and a verified `EMAIL_FROM` sender for email delivery. Old Supabase environment variables are no longer used and may be removed.

Validation commands:

```bash
pnpm test:db
pnpm test:http  # with the app running at TEST_BASE_URL, default localhost:3001
pnpm build
```

The database checks use temporary users and records, then remove them. HTTP checks log in with the seeded accounts and revoke their test sessions afterward. They do not send email.

---

## Project Status

🚧 **Currently in active development — Phase 1**

---

## Author

**Md. Shafin Ahmed** — Full Stack Developer & Robotics Engineer
[GitHub](https://github.com/ShafinRME) · [LinkedIn](http://www.linkedin.com/in/mdshafinahmed) · [Portfolio](https://shafin-ahmed.vercel.app/)
