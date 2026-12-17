import { useEffect, useRef, useState } from "react";

const TABS = [
  { id: "web", label: "Web Dashboard", icon: "📊" },
  { id: "deviceDashboard", label: "Device Dashboard", icon: "📈" },
  { id: "register", label: "Register Users", icon: "👥" },
];

function WaterCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;

    let frame;
    let time = 0;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = () => {
      time += 0.022;
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      [
        { base: 0.52, a: 2.4, b: 1.2, phase: 0.8, second: 0.5, opacity: 0.18 },
        { base: 0.62, a: 2.8, b: 1.6, phase: 1.4, second: 0.9, opacity: 0.28 },
      ].forEach((wave, index) => {
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 2) {
          const y =
            height * wave.base +
            Math.sin((x / width) * Math.PI * wave.a + time * wave.phase + index) * height * 0.13 +
            Math.sin((x / width) * Math.PI * wave.b + time * wave.second) * height * 0.07;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = `rgba(255,255,255,${wave.opacity})`;
        ctx.fill();
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full rounded-lg" />;
}

function useScrollBehavior() {
  const [ratio, setRatio] = useState(0);
  const [visible, setVisible] = useState(true);
  const lastY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY.current;
        if (delta > 2 && y > 40) setVisible(false);
        else if (delta < -2 || y <= 40) setVisible(true);
        setRatio(Math.min(y / 120, 1));
        lastY.current = y;
        ticking.current = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return { ratio, visible };
}

export default function DashboardTabBar({ activeTab, onActivate }) {
  const tabRefs = useRef([]);
  const [pill, setPill] = useState({ width: 0, left: 0 });
  const { ratio, visible } = useScrollBehavior();
  const tint = "219,234,254";
  const blur = Math.round(8 + ratio * 20);
  const saturation = Math.round(130 + ratio * 70);
  const glowOpacity = 0.25 + ratio * 0.35;
  const scale = 1 - ratio * 0.025;

  useEffect(() => {
    const updatePill = () => {
      const index = TABS.findIndex((tab) => tab.id === activeTab);
      const activeElement = tabRefs.current[index];
      if (activeElement) {
        setPill({ width: activeElement.offsetWidth, left: activeElement.offsetLeft });
      }
    };
    updatePill();
    window.addEventListener("resize", updatePill);
    return () => window.removeEventListener("resize", updatePill);
  }, [activeTab]);

  return (
    <>
      <style>{`
        @keyframes dashboardTabRipple { to { transform: translate(-50%,-50%) scale(18); opacity: 0; } }
        @keyframes dashboardDroplet { 0% { transform: translateY(0) scale(1); opacity:.5; } 50% { transform:translateY(-5px) scale(1.3); opacity:.9; } 100% { transform:translateY(2px) scale(.85); opacity:.3; } }
        .dashboard-tab-surface { background: linear-gradient(135deg, rgba(255,255,255,.95) 0%, rgba(219,234,254,.35) 30%, rgba(219,234,254,.55) 70%, rgba(219,234,254,.85) 100%); border: 1px solid rgba(255,255,255,var(--dashboard-tab-border)); }
        .dark .dashboard-tab-surface { background: linear-gradient(135deg, rgba(31,41,55,.92) 0%, rgba(219,234,254,.18) 40%, rgba(17,24,39,.95) 100%); border-color: rgba(255,255,255,.06); }
        .dashboard-tab-floating { position:relative; width:calc(100vw - 32px); max-width:850px; margin:-36px auto 10px; }
        @media (min-width:768px) { .dashboard-tab-floating { position:fixed; top:90px; left:50%; z-index:888; width:850px; margin:0; opacity:var(--dashboard-tab-opacity); pointer-events:var(--dashboard-tab-pointer); transform:translateX(-50%) translateY(var(--dashboard-tab-offset)) scale(var(--dashboard-tab-scale)); transition:opacity .38s cubic-bezier(.34,1.56,.64,1), transform .38s cubic-bezier(.34,1.56,.64,1); transform-origin:top center; will-change:opacity,transform; } }
        @media (prefers-reduced-motion: reduce) { .dashboard-tab-surface *, .dashboard-tab-surface { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
      `}</style>

      <div
        className="dashboard-tab-floating"
        style={{
          "--dashboard-tab-opacity": visible ? 1 : 0,
          "--dashboard-tab-pointer": visible ? "auto" : "none",
          "--dashboard-tab-offset": visible ? "0px" : "-24px",
          "--dashboard-tab-scale": scale,
        }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -inset-3 rounded-2xl transition-all duration-500" style={{ background: `radial-gradient(ellipse 80% 60% at 50% 50%, rgba(225,29,72,${glowOpacity}), transparent 70%)`, filter: `blur(${10 + ratio * 12}px)` }} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl" style={{ opacity: ratio * 0.9, transition: "opacity .4s ease" }}>
          {[
            ["8%", "18%", 3, "2.1s", "0s"], ["22%", "55%", 2, "2.8s", ".4s"],
            ["38%", "25%", 4, "1.9s", ".8s"], ["55%", "65%", 2, "3.2s", ".2s"],
            ["70%", "20%", 3, "2.4s", "1.1s"], ["85%", "50%", 2, "2s", ".6s"],
          ].map(([left, top, size, duration, delay], index) => (
            <span key={index} className="absolute rounded-full" style={{ left, top, width: size, height: size, background: "radial-gradient(circle at 35% 35%, rgba(255,255,255,.95), rgba(255,255,255,.3))", boxShadow: `0 0 ${size}px rgba(255,255,255,.6)`, animation: `dashboardDroplet ${duration} ease-in-out ${delay} infinite alternate` }} />
          ))}
        </div>

        <ul
          role="tablist"
          aria-label="Dashboard sections"
          className="dashboard-tab-surface relative m-0 flex w-full list-none flex-nowrap overflow-x-auto rounded-xl px-1.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            "--dashboard-tab-border": (0.1 + ratio * 0.25).toFixed(3),
            backdropFilter: `blur(${blur}px) saturate(${saturation}%) brightness(${100 + ratio * 8}%)`,
            WebkitBackdropFilter: `blur(${blur}px) saturate(${saturation}%) brightness(${100 + ratio * 8}%)`,
            boxShadow: `0 ${4 + ratio * 12}px ${12 + ratio * 28}px rgba(0,0,0,${(0.04 + ratio * 0.18).toFixed(3)})`,
            transition: "all .35s ease",
          }}
        >
          <li aria-hidden="true" className="pointer-events-none absolute bottom-1.5 top-1.5 overflow-hidden rounded-lg bg-gradient-to-br from-rose-500 to-pink-700 shadow-lg transition-all duration-300 ease-out" style={{ width: pill.width, left: pill.left, zIndex: 0 }}>
            <WaterCanvas />
          </li>
          {TABS.map((tab, index) => (
            <li key={tab.id} ref={(element) => { tabRefs.current[index] = element; }} className="relative min-w-0 text-center" style={{ zIndex: 1, flex: "1 1 0" }}>
              <button
                type="button"
                role="tab"
                aria-label={tab.label}
                title={tab.label}
                aria-selected={activeTab === tab.id}
                onClick={(event) => {
                  const bounds = event.currentTarget.getBoundingClientRect();
                  const ripple = document.createElement("span");
                  ripple.className = "pointer-events-none absolute rounded-full bg-white/30";
                  Object.assign(ripple.style, { left: `${event.clientX - bounds.left}px`, top: `${event.clientY - bounds.top}px`, width: "8px", height: "8px", transform: "translate(-50%,-50%) scale(0)", animation: "dashboardTabRipple .6s ease-out forwards" });
                  event.currentTarget.appendChild(ripple);
                  window.setTimeout(() => ripple.remove(), 650);
                  onActivate(tab.id);
                }}
                className={`relative flex min-h-8 w-full cursor-pointer select-none items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-lg border-0 px-2 py-1.5 text-xs font-medium transition-all duration-200 sm:px-3 sm:text-sm ${activeTab === tab.id ? "text-white drop-shadow-sm" : "text-slate-600 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white"}`}
              >
                <span aria-hidden="true" className={`text-base leading-none transition-transform duration-300 ${activeTab === tab.id ? "scale-110" : "scale-100"}`}>{tab.icon}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {activeTab === tab.id && <span aria-hidden="true" className="absolute bottom-0.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-white/60" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
