# RoboSim — Browser-based Robot Arm Simulator

> A free, interactive 6-DOF robot arm simulator running entirely in the browser. Built with Three.js and Next.js by a Robotics & Mechatronics Engineer.

🔗 **Live Demo:** _coming soon_

---

## What is RoboSim?

RoboSim lets you control a 6-joint robot arm in 3D, visualize forward and inverse kinematics, write movement scripts, and learn robotics — all inside your browser with zero installation.

---

## Features

- 6-DOF arm with real-time 3D rendering (Three.js)
- Forward kinematics — control each joint angle live
- Inverse kinematics solver with animated iteration
- Monaco code editor — write robot movement scripts
- Trajectory planner with waypoints and playback
- Collision detection with obstacle boxes
- Multiple robot presets (UR5, SCARA, 3-DOF planar)
- Shareable pose URLs
- Interactive tutorial mode
- Dark / light mode

---

## Tech Stack

| Layer       | Technology                    |
| ----------- | ----------------------------- |
| Frontend    | Next.js 14, React, TypeScript |
| 3D Engine   | Three.js                      |
| Styling     | Tailwind CSS, Shadcn/UI       |
| Math        | math.js, KaTeX                |
| Code Editor | Monaco Editor                 |
| Deployment  | Vercel                        |

---

## Branch Strategy

| Branch        | Purpose                                        |
| ------------- | ---------------------------------------------- |
| `main`        | Production only — deployed to Vercel           |
| `development` | Stable integration branch                      |
| `feat/xxx`    | Feature branches — all daily work happens here |

---

## Local Development

```bash
git clone https://github.com/ShafinRME/robosim.git
cd robosim
npm install
npm run dev
```

---

## Project Status

🚧 **Currently in active development — Phase 1**

---

## Author

**Md. Shafin Ahmed** — Full Stack Developer & Robotics Engineer  
[GitHub](https://github.com/ShafinRME) · [LinkedIn](#) · [Portfolio](#)
