import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/* ========= helpers ========= */
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const mapWindow = (t: number, a: number, b: number) =>
  t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a);
const easeInOutQuad = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ========= assets ========= */
const DEFAULT_DB_ICON = "/icons/db-icon.png";
const DEFAULT_FHIR_ICON = "/icons/fhir-icon.png";
const DEFAULT_PROCESS_ICON = "/icons/process-icon.png";
const DEFAULT_TOKEN_ICON = "/icons/token-icon.png";

/* ========= sizing (2×) ========= */
const DB_SIZE = 450;
const PROCESS_SIZE = 450;
const FHIR_SIZE = 180;
const TOKEN_SIZE = 150;

/* ========= spacing ========= */
const SPACER_EXT_TO_OUR = 120;
const GAP_ROW_BETWEEN = 40;
const STOP_GAP = 16;

/* ========= db icon with inlined label ========= */
const DbIconWithLabel: React.FC<{
  src?: string;
  label: string;
  active?: boolean;
  className?: string;
  size?: number;
}> = ({ src, label, active, className, size = DB_SIZE }) => (
  <motion.div
    className={`relative rounded-lg shadow-md overflow-hidden select-none ${className ?? ""}`}
    style={{ width: size, height: size }}
    animate={active ? { boxShadow: "0 0 0 10px rgba(16,185,129,.30)" } : { boxShadow: "0 0 0 0 rgba(0,0,0,0)" }}
    transition={{ type: "spring", stiffness: 220, damping: 20 }}
  >
    <img
      src={src || DEFAULT_DB_ICON}
      alt={label}
      className="absolute inset-0 w-full h-full object-contain"
      onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_DB_ICON; }}
      onLoad={() => window.dispatchEvent(new Event("pipeline:recompute"))}
      draggable={false}
    />
    <div className="absolute inset-0 flex items-center justify-center p-2">
      <span className="text-[12px] md:text-[13px] font-bold text-white bg-black/70 px-2.5 py-1 rounded whitespace-pre-line text-center">
        {label}
      </span>
    </div>
  </motion.div>
);

/* ========= process icon with inlined label ========= */
const ProcessIconWithLabel = React.forwardRef<HTMLDivElement, {
  label: string;
  src?: string;
  active?: boolean;
  size?: number;
}>(({ label, src, active, size = PROCESS_SIZE }, ref) => (
  <motion.div
    ref={ref}
    className="relative rounded-lg shadow-md overflow-hidden select-none"
    style={{ width: size, height: size }}
    animate={active ? { boxShadow: "0 0 0 8px rgba(59,130,246,.30)", scale: 1.02 } : { boxShadow: "0 0 0 0 rgba(0,0,0,0)", scale: 1 }}
    transition={{ type: "spring", stiffness: 220, damping: 20 }}
  >
    <img
      src={src || DEFAULT_PROCESS_ICON}
      alt={label}
      className="absolute inset-0 w-full h-full object-contain"
      onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_PROCESS_ICON; }}
      onLoad={() => window.dispatchEvent(new Event("pipeline:recompute"))}
      draggable={false}
    />
    <div className="absolute inset-0 flex items-center justify-center p-2">
      <span className="text-[12px] md:text-[13px] font-bold text-white bg-black/70 px-2.5 py-1 rounded whitespace-pre-line text-center">
        {label}
      </span>
    </div>
  </motion.div>
));
ProcessIconWithLabel.displayName = "ProcessIconWithLabel";

/* ========= animated arrow ========= */
const AnimatedArrow: React.FC<{
  progress: number;
  length?: number;
  sticky?: boolean;
  resetKey?: number;
  endMargin?: number;
  headFadeUntil?: number;
}> = ({
  progress,
  length = 160,
  sticky = true,
  resetKey,
  endMargin = 0,
  headFadeUntil = 0.08,
}) => {
  const p = clamp01(progress);
  const [latched, setLatched] = useState(false);

  useEffect(() => { if (sticky && p >= 1 && !latched) setLatched(true); }, [p, sticky, latched]);
  useEffect(() => { setLatched(false); }, [resetKey]);

  const usable = Math.max(0, length - endMargin);
  const width = latched ? usable : usable * p;
  const headOpacity = latched ? 1 : p <= headFadeUntil ? 0 : 1;

  return (
    <div className="relative flex items-center gap-2">
      <div className="relative h-[3px] bg-slate-300 w-[1px] overflow-visible rounded">
        <motion.div
          className="absolute top-0 left-0 h-[3px] bg-slate-500"
          animate={{ width }}
          transition={{ type: "tween", ease: "easeOut", duration: 0.2 }}
          style={{ willChange: "width" }}
        />
      </div>
      <motion.div
        className="w-0 h-0 border-y-[10px] border-y-transparent border-l-[18px] border-l-slate-500"
        animate={{ x: width, opacity: headOpacity }}
        transition={{ type: "tween", ease: "easeOut", duration: 0.2 }}
        style={{ marginLeft: -18 }}
      />
    </div>
  );
};

/* ========= packet along an SVG path ========= */
const PacketAlongPath: React.FC<{
  progress: number;
  pathD: string;
  children: React.ReactNode;
  offset?: [number, number];
  rotateToPath?: boolean;
  debugStroke?: boolean;
  fadeFrom?: number;
}> = ({
  progress,
  pathD,
  children,
  offset = [0, -32],
  rotateToPath = true,
  debugStroke = false,
  fadeFrom = 0.85,
}) => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [len, setLen] = useState(1);

  useLayoutEffect(() => {
    const updateLen = () => {
      if (pathRef.current) {
        const L = pathRef.current.getTotalLength();
        setLen(Number.isFinite(L) && L > 0 ? L : 1);
      }
    };
    updateLen();

    const svg = pathRef.current?.ownerSVGElement;
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && svg) {
      ro = new ResizeObserver(updateLen);
      ro.observe(svg);
    }
    const onWinResize = () => updateLen();
    if (typeof window !== "undefined") window.addEventListener("resize", onWinResize);

    return () => {
      ro?.disconnect();
      if (typeof window !== "undefined") window.removeEventListener("resize", onWinResize);
    };
  }, [pathD]);

  const p = clamp01(progress);
  if (p <= 0 || p >= 1) return null;

  const path = pathRef.current;
  const total = len || 1;
  const pt = path?.getPointAtLength(total * p) ?? { x: 0, y: 0 };

  let angle = 0;
  if (rotateToPath && path) {
    const EPS = 0.75;
    const p1 = path.getPointAtLength(Math.max(0, total * p - EPS));
    const p2 = path.getPointAtLength(Math.min(total, total * p + EPS));
    angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
  }

  const tail = p < fadeFrom ? 1 : 1 - (p - fadeFrom) / (1 - fadeFrom);

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <svg className="absolute inset-0 w-full h-full" style={{ display: "block" }}>
        <path
          ref={pathRef}
          d={pathD}
          fill="none"
          stroke={debugStroke ? "rgba(0,0,0,.25)" : "none"}
          strokeWidth={debugStroke ? 1 : 0}
        />
      </svg>

      <motion.div
        className="absolute will-change-transform"
        style={{
          opacity: Math.max(0, Math.min(1, tail)),
          transform: `translate3d(${pt.x + offset[0]}px, ${pt.y + offset[1]}px, 0) rotate(${angle}deg)`,
        }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
      >
        {children}
      </motion.div>
    </div>
  );
};

/* ========= main component ========= */
type DbIconPaths = {
  external?: string;
  our?: string;
  token?: string;
};

export default function DataPipelineAnimation({
  speed = 1,
  dbIcons,
  processIcon = DEFAULT_PROCESS_ICON,
  fhirIcon = DEFAULT_FHIR_ICON,
  tokenIcon = DEFAULT_TOKEN_ICON,
  start = true,
  loop = false,
  loopDelayMs = 800,
  onComplete,
  debugStroke = false,
}: {
  speed?: number;
  dbIcons?: DbIconPaths;
  processIcon?: string;
  fhirIcon?: string;
  tokenIcon?: string;
  start?: boolean;
  loop?: boolean;
  loopDelayMs?: number;
  onComplete?: () => void;
  debugStroke?: boolean;
}) {
  const [t, setT] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [paths, setPaths] = useState({ A: "", C: "" });

  const [arrowLen, setArrowLen] = useState({
    ourToMgmt: 200,
    p1ToP2: 110,
    p2ToP3: 110,
    mgmtToToken: 220,
  });

  const rafRef = useRef(0);
  const loopTimeoutRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  // geometry refs
  const rootRef = useRef<HTMLDivElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const externalRef = useRef<HTMLDivElement | null>(null);
  const ourRef = useRef<HTMLDivElement | null>(null);
  const mgmtRef = useRef<HTMLDivElement | null>(null);
  const tokenRef = useRef<HTMLDivElement | null>(null);

  // internal process refs
  const p1Ref = useRef<HTMLDivElement | null>(null);
  const p2Ref = useRef<HTMLDivElement | null>(null);
  const p3Ref = useRef<HTMLDivElement | null>(null);

  // arrow start container refs
  const ourToMgmtArrowRef = useRef<HTMLDivElement | null>(null);
  const p1ToP2ArrowRef = useRef<HTMLDivElement | null>(null);
  const p2ToP3ArrowRef = useRef<HTMLDivElement | null>(null);
  const mgmtToTokenArrowRef = useRef<HTMLDivElement | null>(null);

  // autoplay timeline (stop RAF when done if not looping)
  useEffect(() => {
    if (!start) return;
    completedRef.current = false;
    rootRef.current?.setAttribute("data-done", "false");
    let last = performance.now();

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setT((prev) => {
        if (prev >= 1) return 1;
        const next = Math.min(1, prev + (dt * Math.max(0.0001, speed)) / 12000);
        if (next === 1 && !completedRef.current) {
          completedRef.current = true;
          rootRef.current?.setAttribute("data-done", "true");
          onComplete?.();

          if (loop) {
            if (loopTimeoutRef.current) window.clearTimeout(loopTimeoutRef.current);
            loopTimeoutRef.current = window.setTimeout(() => {
              setCycle((c) => c + 1);
              setT(0);
              rootRef.current?.setAttribute("data-done", "false");
              completedRef.current = false;
              rafRef.current = requestAnimationFrame(tick);
            }, loopDelayMs);
          } else {
            cancelAnimationFrame(rafRef.current);
          }
        }
        return next;
      });

      if (!completedRef.current || loop) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [start, speed, loop, loopDelayMs, onComplete]);

  /* ====== Timeline windows ====== */
  const pA = easeInOutQuad(mapWindow(t, 0.0, 0.45));
  const pArr2 = easeInOutQuad(mapWindow(t, 0.45, 0.62));
  const pM = easeInOutQuad(mapWindow(t, 0.62, 0.9));
  const pArr3 = easeInOutQuad(mapWindow(t, 0.9, 1.0));
  const pToken = Math.min(0.96, pArr3 * 0.96);

  const activeExternal = t < 0.45;
  const activeOur = t >= 0.15;
  const activeMgmt = t >= 0.62;

  // geometry helpers
  const getRect = (el?: HTMLElement | null) =>
    el?.getBoundingClientRect() ??
    ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 } as DOMRect);
  const getWrapRect = () =>
    wrapRef.current?.getBoundingClientRect() ?? ({ left: 0, top: 0 } as DOMRect);

  const ptRightCenter = (el?: HTMLElement | null) => {
    const wrap = getWrapRect();
    const r = getRect(el);
    return { x: r.right - wrap.left, y: r.top - wrap.top + r.height / 2 };
  };
  const ptLeftCenter = (el?: HTMLElement | null) => {
    const wrap = getWrapRect();
    const r = getRect(el);
    return { x: r.left - wrap.left, y: r.top - wrap.top + r.height / 2 };
  };
  const ptTopCenter = (el?: HTMLElement | null) => {
    const wrap = getWrapRect();
    const r = getRect(el);
    return { x: r.left - wrap.left + r.width / 2, y: r.top - wrap.top };
  };

  const curveUp = (a: { x: number; y: number }, b: { x: number; y: number }, raise = 64) => {
    const dx = b.x - a.x;
    const c1 = { x: a.x + dx * 0.35, y: Math.min(a.y, b.y) - raise };
    const c2 = { x: a.x + dx * 0.65, y: Math.min(a.y, b.y) - raise };
    return `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`;
  };

  // Compute paths + dynamic arrow lengths
  useLayoutEffect(() => {
    const computeLenToTargetLeft = (
      startRef: React.RefObject<HTMLDivElement>,
      targetRef: React.RefObject<HTMLElement>,
      gap: number
    ) => {
      const wrap = getWrapRect();
      const startRect = startRef.current?.getBoundingClientRect();
      const targetRect = targetRef.current?.getBoundingClientRect();
      if (!startRect || !targetRect) return undefined;

      const startX = startRect.left - wrap.left;
      const targetLeftX = targetRect.left - wrap.left;
      const stopX = targetLeftX - gap;
      const dist = Math.max(0, Math.round(stopX - startX));
      return dist;
    };

    const recompute = () => {
      const A = curveUp(ptTopCenter(externalRef.current), ptTopCenter(ourRef.current), 140);
      const C = curveUp(ptRightCenter(mgmtRef.current), ptLeftCenter(tokenRef.current), 64);

      const ourToMgmt = computeLenToTargetLeft(ourToMgmtArrowRef, mgmtRef, STOP_GAP);
      const p1ToP2 = computeLenToTargetLeft(p1ToP2ArrowRef, p2Ref, STOP_GAP);
      const p2ToP3 = computeLenToTargetLeft(p2ToP3ArrowRef, p3Ref, STOP_GAP);
      const mgmtToToken = computeLenToTargetLeft(mgmtToTokenArrowRef, tokenRef, STOP_GAP);

      setPaths({ A, C });
      setArrowLen((prev) => ({
        ourToMgmt: ourToMgmt ?? prev.ourToMgmt,
        p1ToP2: p1ToP2 ?? prev.p1ToP2,
        p2ToP3: p2ToP3 ?? prev.p2ToP3,
        mgmtToToken: mgmtToToken ?? prev.mgmtToToken,
      }));
    };

    recompute();

    let ro: ResizeObserver | null = null;
    if (wrapRef.current && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(recompute);
      ro.observe(wrapRef.current);
    }
    const onWinResize = () => recompute();
    const onRecompute = () => recompute();

    if (typeof window !== "undefined") {
      window.addEventListener("resize", onWinResize);
      window.addEventListener("pipeline:recompute", onRecompute);
    }

    return () => {
      ro?.disconnect();
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", onWinResize);
        window.removeEventListener("pipeline:recompute", onRecompute);
      }
    };
  }, []);

  const extIcon = dbIcons?.external || DEFAULT_DB_ICON;
  const ourIcon = dbIcons?.our || DEFAULT_DB_ICON;
  const tokIcon = dbIcons?.token || "/icons/queue-icon.png";

  useEffect(() => () => {
    if (loopTimeoutRef.current) window.clearTimeout(loopTimeoutRef.current);
  }, []);

  const m1 = clamp01(pM * 3);
  const m2 = clamp01((pM - 1 / 3) * 3);
  const showP2 = pM >= 1 / 3;
  const showP3 = pM >= 2 / 3;

  return (
    <div
      ref={rootRef}
      className="pipeline-capture w-screen min-h-screen bg-slate-100 flex items-center justify-start overflow-x-auto"
      data-done="false"
    >
      {/* Make inner wrapper grow to content width so the last icon is reachable via horizontal scroll */}
      <div ref={wrapRef} className="pipeline-inner relative inline-block px-8" style={{ minHeight: 440 }}>
        {/* packets layer */}
        <div className="absolute inset-0 z-20">
          {paths.A && pA > 0 && pA < 1 && (
            <PacketAlongPath progress={pA} pathD={paths.A} debugStroke={debugStroke} offset={[0, -52]} fadeFrom={0.8}>
              <img
                src={fhirIcon}
                alt="FHIR"
                className="object-contain drop-shadow"
                style={{ width: FHIR_SIZE, height: FHIR_SIZE }}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_FHIR_ICON; }}
                onLoad={() => window.dispatchEvent(new Event("pipeline:recompute"))}
                draggable={false}
              />
            </PacketAlongPath>
          )}

          {paths.C && pArr3 > 0 && pArr3 < 1 && pToken > 0 && (
            <PacketAlongPath progress={pToken} pathD={paths.C} debugStroke={debugStroke} offset={[0, -30]}>
              <img
                src={tokenIcon}
                alt="TOKEN"
                className="object-contain drop-shadow"
                style={{ width: TOKEN_SIZE, height: TOKEN_SIZE }}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_TOKEN_ICON; }}
                onLoad={() => window.dispatchEvent(new Event("pipeline:recompute"))}
                draggable={false}
              />
            </PacketAlongPath>
          )}
        </div>

        {/* row content */}
        <div className="relative z-10 flex items-center" style={{ columnGap: GAP_ROW_BETWEEN }}>
          {/* External DB */}
          <div className="flex items-center" style={{ columnGap: GAP_ROW_BETWEEN }}>
            <div ref={externalRef}>
              <DbIconWithLabel src={extIcon} label={"Clinic\nPatient DB"} active={activeExternal} size={DB_SIZE} />
            </div>
            <div style={{ marginRight: SPACER_EXT_TO_OUR }} />
          </div>

          {/* Our DB -> Management */}
          <div className="flex items-center" style={{ columnGap: GAP_ROW_BETWEEN }}>
            <div ref={ourRef}>
              <DbIconWithLabel src={ourIcon} label={"Our\nDB"} active={activeOur} size={DB_SIZE} />
            </div>

            <div ref={ourToMgmtArrowRef}>
              <AnimatedArrow progress={pArr2} length={arrowLen.ourToMgmt} sticky resetKey={cycle} endMargin={0} />
            </div>
          </div>

          {/* Management Process cluster */}
          <div className="ml-10 mr-10" ref={mgmtRef}>
            <div className="rounded-2xl px-6 py-5 border bg-[#244f9b] text-white shadow-sm inline-block">
              <div className="text-Large font-bold opacity-100 mb-2">CheckIn Process</div>
              <div className="flex items-center gap-6">
                <ProcessIconWithLabel ref={p1Ref} label="Consent" src={processIcon} active={activeMgmt} size={PROCESS_SIZE} />

                <div ref={p1ToP2ArrowRef}>
                  <AnimatedArrow progress={m1} length={arrowLen.p1ToP2} sticky resetKey={cycle} endMargin={0} />
                </div>

                <ProcessIconWithLabel ref={p2Ref} label="Payment" src={processIcon} active={showP2} size={PROCESS_SIZE} />

                <div ref={p2ToP3ArrowRef}>
                  <AnimatedArrow progress={m2} length={arrowLen.p2ToP3} sticky resetKey={cycle} endMargin={0} />
                </div>

                <ProcessIconWithLabel
                  ref={p3Ref}
                  label={"Bar Code\nWrist Band\nQueue Token"}
                  src={processIcon}
                  active={showP3}
                  size={PROCESS_SIZE}
                />
              </div>
            </div>
          </div>

          {/* Mgmt -> Token */}
          <div className="flex items-center gap-6">
            <div ref={mgmtToTokenArrowRef}>
              <AnimatedArrow progress={pArr3} length={arrowLen.mgmtToToken} sticky resetKey={cycle} endMargin={0} />
            </div>
          </div>

          {/* Token DB */}
          <div ref={tokenRef}>
            <DbIconWithLabel
              src={tokIcon}
              label={"Queue Token\nProvider Name\nCheckIn Time\nStatus\nExpected Waiting Time"}
              size={DB_SIZE}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
