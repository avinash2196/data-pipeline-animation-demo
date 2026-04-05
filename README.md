> This repository is intended for learning, experimentation, and reference purposes. It is not designed as a production-grade system.

# data-pipeline-animation-demo

An animated, interactive visualisation of a healthcare data pipeline built with React, TypeScript, Framer Motion, and Tailwind CSS.

---

## Overview

This project renders a step-by-step animated diagram showing how patient data flows from an external clinic database through an internal processing system and out to a queue-token provider.

The animation is driven by a single global timeline value `t ∈ [0, 1]` that is advanced by `requestAnimationFrame`. Each visual element watches a sub-window of that timeline, which guarantees that all nodes, arrows, and travelling packets stay in sync without any manual coordination.

**Why this problem matters in real-world systems:**
Data pipeline visualisations help engineers, product managers, and clinical staff understand complex multi-stage processing flows at a glance. Animation makes the ordering and dependencies between stages immediately obvious and is far easier to communicate in demos and documentation than static diagrams.

---

## Real-World Context

The pipeline shown here loosely models a **healthcare patient check-in flow**:

| Stage | Real-world analogy |
|---|---|
| External Clinic Patient DB | Source EMR / EHR system exporting FHIR records |
| FHIR packet arc | HL7 FHIR message transmitted over an API |
| Our DB | Internal patient registry / normalised data store |
| CheckIn Process | Business workflow engine (consent → payment → identification) |
| Queue Token Provider | Real-time queue management system (e.g. nurse call system) |

Similar animated pipeline diagrams are used in:
- Monitoring dashboards for data-ingestion platforms (Kafka, Airflow, dbt)
- Hospital information system onboarding materials
- Conference talks and architecture review presentations

---

## What This Repo Demonstrates

- **Single-timeline animation model** — one `t` value drives all elements
- **Sub-window projection** — `mapWindow(t, a, b)` isolates stages without separate timers
- **Easing** — `easeInOutQuad` gives natural acceleration / deceleration
- **Dynamic geometry** — arrow lengths recalculate via `getBoundingClientRect` and `ResizeObserver` so the layout is responsive
- **SVG path interpolation** — `getPointAtLength` places travelling icons on Bézier arcs
- **Framer Motion** — declarative spring animations for glow rings and scale
- **Component decomposition** — `DbIconWithLabel`, `ProcessIconWithLabel`, `AnimatedArrow`, and `PacketAlongPath` are small, focused, and reusable
- **Pure utility extraction** — `animationHelpers.ts` separates math from rendering, enabling deterministic unit tests

---

## Architecture / Component Flow

```
App
 └─ DataPipelineAnimation          ← owns global timeline (t ∈ [0,1])
      │
      ├─ DbIconWithLabel            ← "Clinic Patient DB"  (source, glows green while active)
      │
      ├─ PacketAlongPath            ← FHIR packet travels on cubic Bézier arc A
      │
      ├─ DbIconWithLabel            ← "Our DB"  (destination, glows green once data arrives)
      │
      ├─ AnimatedArrow              ← arrow grows from Our DB → CheckIn Process
      │
      ├─ CheckIn Process group
      │    ├─ ProcessIconWithLabel  ← "Consent"   (step 1, glows blue while executing)
      │    ├─ AnimatedArrow         ← Consent → Payment
      │    ├─ ProcessIconWithLabel  ← "Payment"   (step 2)
      │    ├─ AnimatedArrow         ← Payment → Barcode / Queue Token
      │    └─ ProcessIconWithLabel  ← "Barcode / Wrist Band / Queue Token" (step 3)
      │
      ├─ AnimatedArrow              ← arrow grows from CheckIn Process → Token output
      │
      ├─ PacketAlongPath            ← queue token packet travels on cubic Bézier arc C
      │
      └─ DbIconWithLabel            ← "Queue Token Provider"  (output node)
```

**Step-by-step timeline:**

1. `t = 0.00 – 0.45` — FHIR packet arcs from External DB to Our DB  
2. `t = 0.15 – 0.45` — Our DB glow activates (data arriving)  
3. `t = 0.45 – 0.62` — horizontal arrow grows: Our DB → CheckIn Process  
4. `t = 0.62 – 0.90` — three pipeline sub-steps light up sequentially inside CheckIn Process  
5. `t = 0.90 – 1.00` — queue token arrow grows and packet arcs to Token Provider  

Arrow lengths are computed at runtime using `getBoundingClientRect` so the diagram scales correctly at any viewport width.

---

## Tech Stack

| Tool | Purpose |
|---|---|
| [React 19](https://react.dev) | Component model and rendering |
| [TypeScript 5](https://www.typescriptlang.org) | Static typing |
| [Framer Motion 12](https://www.framer.com/motion/) | Declarative spring animations |
| [Tailwind CSS 4](https://tailwindcss.com) | Utility-first styling |
| [Vite 7](https://vite.dev) | Build tool and dev server |
| [Vitest 3](https://vitest.dev) | Unit and component testing |
| [Testing Library](https://testing-library.com) | DOM interaction helpers for tests |

---

## Project Structure

```
data-pipeline-animation-demo/
├── public/
│   └── icons/              # PNG icons used by the pipeline nodes
│       ├── db-icon.png
│       ├── fhir-icon.png
│       ├── process-icon.png
│       ├── queue-icon.png
│       └── token-icon.png
├── src/
│   ├── flows/
│   │   └── data-pipeline/
│   │       ├── DataPipelineAnimation.tsx       # Main animation component
│   │       └── DataPipelineAnimation.test.tsx  # Component integration tests
│   ├── utils/
│   │   ├── animationHelpers.ts                 # Pure math utilities (clamp, ease, mapWindow)
│   │   └── animationHelpers.test.ts            # Unit tests for helpers
│   ├── test/
│   │   └── setup.ts                            # Vitest global test setup
│   ├── App.tsx                                 # Entry component
│   ├── main.tsx                                # React DOM bootstrap
│   └── index.css                               # Base styles + Tailwind import
├── index.html
├── vite.config.ts                              # Vite + Vitest configuration
├── tsconfig.app.json
├── package.json
├── LICENSE
└── README.md
```

---

## How to Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. The animation starts automatically and loops indefinitely.

**Build for production:**

```bash
npm run build       # compiles TypeScript and bundles with Vite
npm run preview     # serves the production build locally
```

---

## How to Run Tests

```bash
# Run all tests once
npm test

# Run tests in watch mode (re-runs on file save)
npm run test:watch
```

Tests are split into two suites:

| File | Type | What it covers |
|---|---|---|
| `src/utils/animationHelpers.test.ts` | Unit | `clamp01`, `mapWindow`, `easeInOutQuad` boundary and correctness |
| `src/flows/data-pipeline/DataPipelineAnimation.test.tsx` | Component | Render output, labels, props, `onComplete` callback |

---

## Example Usage

**Embedding the animation in your own page:**

```tsx
import DataPipelineAnimation from "./flows/data-pipeline/DataPipelineAnimation";

// Play once
<DataPipelineAnimation />

// Loop continuously with a 1-second pause between cycles
<DataPipelineAnimation loop loopDelayMs={1000} />

// Start paused, then trigger via state
const [playing, setPlaying] = useState(false);
<DataPipelineAnimation start={playing} onComplete={() => console.log("done")} />

// Custom icons
<DataPipelineAnimation
  dbIcons={{ external: "/my-source.png", our: "/my-db.png" }}
  processIcon="/my-step.png"
  fhirIcon="/my-packet.png"
/>

// Faster playback (good for automated screenshots)
<DataPipelineAnimation speed={3} />
```

---

## Learning Outcomes

After studying this repository you should be able to:

- Explain the **single-timeline animation pattern** and why it simplifies synchronisation
- Implement `mapWindow` to project sub-windows out of a global progress value
- Use `requestAnimationFrame` for frame-rate-independent animation
- Apply `getPointAtLength` to move elements along an SVG path
- Use `ResizeObserver` to respond to container size changes
- Write unit tests for pure functions and smoke tests for React components with Vitest and Testing Library
- Extract pure utilities from UI code to improve testability

---

## Limitations

This is a **learning project**, not a production system. Specific simplifications include:

- **No real data** — all labels and icons are static; no API calls are made
- **No accessibility** — the animation has no `prefers-reduced-motion` support and no ARIA attributes
- **No error boundaries** — a broken icon silently falls back; no user-facing error state
- **Fixed pipeline shape** — the number of stages and their order are hardcoded; a real system would render from a data model
- **No state management** — `loop` and `start` are props, not application-level state
- **Icon sizing** — node icons are 450 × 450 CSS pixels and do not scale down on small screens without horizontal scrolling

---

## Future Improvements

- Add `prefers-reduced-motion` support (pause or simplify animation for users who need it)
- Drive pipeline stages from a data array so the component is fully configurable
- Add a playback control bar (play / pause / scrub)
- Replace PNG icons with SVG for resolution-independent rendering
- Add Playwright end-to-end tests to screenshot the finished animation

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

