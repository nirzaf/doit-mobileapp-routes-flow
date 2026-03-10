import React, { useState } from "react";
import { 
  Play, 
  Split, 
  Smartphone, 
  Layers, 
  Lock, 
  ShieldAlert, 
  LayoutDashboard, 
  PanelBottom,
  Database,
  Fingerprint,
  Activity,
  Zap,
  Repeat
} from "lucide-react";

// --- Exhaustive Data Definition based on Master Workflow ---
const nodes = {
  // Layer 0: Entry Surfaces
  launch: { id: "launch", label: "App Launch (/)", sub: "AuthWrapper", x: 50, y: 4, type: "entry", metrics: "State: Resolving" },
  dashboard: { id: "dashboard", label: "Welcome Screen", sub: "/dashboard", x: 25, y: 4, type: "screen", metrics: "Unauth Entry" },
  auth: { id: "auth", label: "Auth Provider", sub: "/auth", x: 25, y: 11, type: "screen", metrics: "Google / Apple SSO" },

  // Layer 1: Auth & Onboarding Guards
  auth_guard: { id: "auth_guard", label: "AuthGuard", sub: "Is Authenticated?", x: 50, y: 11, type: "decision", metrics: "Session Check" },
  onboard_guard: { id: "onboard_guard", label: "OnboardingGuard", sub: "Onboarding Complete?", x: 50, y: 19, type: "decision", metrics: "Profile Validation" },
  onboarding: { id: "onboarding", label: "11-Step Onboarding", sub: "/profile-setup -> /app-settings", x: 75, y: 11, type: "group", metrics: "Persisted step index" },
  onboard_comp: { id: "onboard_comp", label: "Onboarding Completion", sub: "/onboarding-completion", x: 75, y: 19, type: "screen", metrics: "Polls Firestore DB" },

  // Layer 2: Core PlanGuard & Gateway
  plan_guard: { id: "plan_guard", label: "PlanGuard Logic", sub: "Sub, Grace & Plan State", x: 50, y: 28, type: "decision", metrics: "Core Router Switch" },
  app_preview: { id: "app_preview", label: "Locked App Preview", sub: "/app-preview", x: 20, y: 35, type: "locked", metrics: "Paywall UI" },
  plan_gen: { id: "plan_gen", label: "Plan Generation", sub: "/plan-generation", x: 80, y: 35, type: "screen", metrics: "Polls Workout/Diet" },
  plan_appr: { id: "plan_appr", label: "Plan Approval", sub: "/plan-approval", x: 70, y: 43, type: "restricted", metrics: "Pending Coach CPT" },
  plan_regen: { id: "plan_regen", label: "Plan Regeneration", sub: "/plan-regeneration", x: 95, y: 43, type: "screen", metrics: "Revision Flow" },

  // Layer 3: Comprehensive Payment Flows
  sub_choice: { id: "sub_choice", label: "Subscription Choice", sub: "/subscription-choice", x: 20, y: 43, type: "screen", metrics: "Select Paid Plan" },
  skipcash: { id: "skipcash", label: "SkipCash Payment", sub: "/skipcash-payment", x: 20, y: 52, type: "screen", metrics: "Creates Session" },
  webview: { id: "webview", label: "Payment Webview", sub: "/payment-webview", x: 5, y: 60, type: "screen", metrics: "In-App Browser" },
  pay_fail: { id: "pay_fail", label: "Payment Failure", sub: "/payment-failure", x: 30, y: 60, type: "screen", metrics: "Failure Counter++" },
  
  callback: { id: "callback", label: "Payment Callback", sub: "/payment-callback", x: 50, y: 43, type: "entry", metrics: "Deep-link Handler" },
  congrats: { id: "congrats", label: "Congratulations", sub: "/subscription-congratulations", x: 50, y: 52, type: "screen", metrics: "State Verifier" },
  sub_manage: { id: "sub_manage", label: "Sub Management", sub: "/subscription-management", x: 50, y: 60, type: "screen", metrics: "Active Plan View" },
  sub_error: { id: "sub_error", label: "Subscription Error", sub: "/subscription-error", x: 65, y: 52, type: "screen", metrics: "Loop Count >= 3" },

  // Layer 4: Main Application Shell
  main_dash: { id: "main_dash", label: "Main Shell (Stack)", sub: "/main-dashboard", x: 50, y: 70, type: "main", metrics: "4-Tab Indexed Stack" },
  tab_home: { id: "tab_home", label: "Home Tab", sub: "Daily Summary", x: 15, y: 78, type: "tab", metrics: "Dashboard Stats" },
  tab_work: { id: "tab_work", label: "Workouts Tab", sub: "/workouts", x: 38, y: 78, type: "tab", metrics: "Today/Week/Month" },
  tab_diet: { id: "tab_diet", label: "Diet Tab", sub: "/diet", x: 62, y: 78, type: "tab", metrics: "Meal Tracking" },
  tab_prof: { id: "tab_prof", label: "Profile Tab", sub: "/profile", x: 85, y: 78, type: "tab", metrics: "Settings Portal" },

  // Layer 5: Execution & Secondary Routes
  work_play: { id: "work_play", label: "Workout Player", sub: "/workout-player", x: 26, y: 87, type: "screen", metrics: "Active Execution" },
  work_comp: { id: "work_comp", label: "Workout Completion", sub: "/workout-completion", x: 50, y: 87, type: "screen", metrics: "Post-Workout Summary" },
  
  settings: { id: "settings", label: "Settings", sub: "/settings/*", x: 70, y: 87, type: "screen", metrics: "Prefs & History" },
  support: { id: "support", label: "Support & Legal", sub: "/support, /about...", x: 85, y: 87, type: "screen", metrics: "FAQ, Privacy, Terms" },
  coach: { id: "coach", label: "Coach & Appointments", sub: "/coach/:id, /appointments", x: 95, y: 78, type: "screen", metrics: "Messaging, Booking" },
  pending_notice: { id: "pending_notice", label: "Verification Notice", sub: "/pending-verification-notice", x: 95, y: 87, type: "restricted", metrics: "Restricted Access Guard" },
};

const edges = [
  // Entry -> Auth
  { from: "launch", to: "auth_guard" },
  { from: "auth_guard", to: "dashboard", label: "False" },
  { from: "auth_guard", to: "auth", label: "False" },
  { from: "auth_guard", to: "onboard_guard", label: "True" },
  { from: "auth", to: "onboard_guard", label: "Success" },

  // Onboarding
  { from: "onboard_guard", to: "onboarding", label: "False" },
  { from: "onboarding", to: "onboard_comp" },
  { from: "onboard_comp", to: "sub_choice", label: "isOnboardingFlow" },
  { from: "onboard_guard", to: "plan_guard", label: "True" },

  // PlanGuard Branching
  { from: "plan_guard", to: "app_preview", label: "No Sub & No Grace" },
  { from: "plan_guard", to: "main_dash", label: "Grace / Pending Verify" },
  { from: "plan_guard", to: "plan_gen", label: "Active, Plans Missing" },
  { from: "plan_guard", to: "plan_appr", label: "Pending Approval" },
  { from: "plan_guard", to: "main_dash", label: "Active & Plans Ready" },

  // Primary Payment Flow
  { from: "app_preview", to: "sub_choice", label: "Upgrade" },
  { from: "sub_choice", to: "skipcash" },
  { from: "skipcash", to: "webview", label: "Open Session" },
  { from: "webview", to: "skipcash", label: "Return Success / Fail" },
  { from: "skipcash", to: "pay_fail", label: "Handle Failure" },
  { from: "skipcash", to: "main_dash", label: "Verify Active == true" },

  // Callback / Deep Link Flow
  { from: "callback", to: "congrats", label: "Success" },
  { from: "congrats", to: "sub_manage" },
  { from: "callback", to: "sub_choice", label: "Fail / Cancel" },
  { from: "callback", to: "sub_error", label: "Fail (Loop >= 3)" },

  // Plan Generation & Coach Approval
  { from: "plan_gen", to: "main_dash", label: "Plans Ready" },
  { from: "plan_gen", to: "plan_appr", label: "Needs Coach" },
  { from: "plan_appr", to: "main_dash", label: "Approved" },
  { from: "plan_appr", to: "plan_regen", label: "Needs Revision" },
  { from: "plan_regen", to: "plan_gen", label: "Regenerate" },

  // App Shell & Tabs
  { from: "main_dash", to: "tab_home" },
  { from: "main_dash", to: "tab_work" },
  { from: "main_dash", to: "tab_diet" },
  { from: "main_dash", to: "tab_prof" },

  // Workout Execution Flow
  { from: "tab_work", to: "work_play", label: "Start" },
  { from: "work_play", to: "work_comp", label: "Finish" },
  { from: "work_comp", to: "main_dash" },

  // Profile Secondary Routes
  { from: "tab_prof", to: "settings" },
  { from: "tab_prof", to: "support" },
  { from: "tab_prof", to: "coach" },
  { from: "coach", to: "pending_notice", label: "If Pending Verification" },
];

// --- Theme & Aesthetics (Professional Light Mode) ---
const typeConfig = {
  entry:      { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", glow: "shadow-[0_4px_15px_rgba(16,185,129,0.15)]", icon: Play },
  decision:   { color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", glow: "shadow-[0_4px_15px_rgba(245,158,11,0.15)]", icon: Split },
  screen:     { color: "text-sky-600", bg: "bg-sky-50", border: "border-sky-200", glow: "shadow-[0_4px_15px_rgba(14,165,233,0.15)]", icon: Smartphone },
  group:      { color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200", glow: "shadow-[0_4px_15px_rgba(168,85,247,0.15)]", icon: Layers },
  locked:     { color: "text-rose-600", bg: "bg-rose-50", border: "border-rose-200", glow: "shadow-[0_4px_15px_rgba(225,29,72,0.15)]", icon: Lock },
  restricted: { color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200", glow: "shadow-[0_4px_15px_rgba(249,115,22,0.15)]", icon: ShieldAlert },
  main:       { color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200", glow: "shadow-[0_4px_15px_rgba(99,102,241,0.15)]", icon: LayoutDashboard },
  tab:        { color: "text-slate-600", bg: "bg-white", border: "border-slate-300", glow: "shadow-[0_4px_15px_rgba(148,163,184,0.15)]", icon: PanelBottom },
};

export default function App() {
  const [hovered, setHovered] = useState(null);
  const [active, setActive] = useState(null);

  // Expanded Canvas Dimensions for complex mapping
  const W = 1300, H = 1400;
  const nodeW = 170, nodeH = 58;

  const px = (x) => (x / 100) * W;
  const py = (y) => (y / 100) * H;
  const getCenter = (id) => ({ x: px(nodes[id].x), y: py(nodes[id].y) });

  // Intelligent Edge Anchoring
  const getEdgeAnchors = (fCenter, tCenter) => {
    const dx = tCenter.x - fCenter.x;
    const dy = tCenter.y - fCenter.y;
    
    let x1 = fCenter.x, y1 = fCenter.y;
    let x2 = tCenter.x, y2 = tCenter.y;

    if (Math.abs(dy) > Math.abs(dx)) {
      y1 += dy > 0 ? nodeH / 2 : -nodeH / 2;
      y2 += dy > 0 ? -nodeH / 2 : nodeH / 2;
      x1 += dx * 0.15; // Shift to avoid overlap on bi-directional vertical lines
      x2 -= dx * 0.15;
    } else {
      x1 += dx > 0 ? nodeW / 2 : -nodeW / 2;
      x2 += dx > 0 ? -nodeW / 2 : nodeW / 2;
      y1 += dy * 0.15; // Shift to avoid overlap on bi-directional horizontal lines
      y2 -= dy * 0.15;
    }
    return { x1, y1, x2, y2 };
  };

  const renderEdge = (e, i) => {
    const fCenter = getCenter(e.from);
    const tCenter = getCenter(e.to);
    const { x1, y1, x2, y2 } = getEdgeAnchors(fCenter, tCenter);
    
    const isHighlighted = active === e.from || active === e.to;
    const isHov = hovered === e.from || hovered === e.to;
    
    let strokeColor = "#94A3B8"; // High contrast default
    let strokeWidth = 2.5; 
    let opacity = (active || hovered) ? 0.25 : 1; 

    if (isHighlighted) {
      strokeColor = "#0284C7"; // Bright sky blue active
      strokeWidth = 3.5;
      opacity = 1;
    } else if (isHov) {
      strokeColor = "#64748B"; // Slate hover
      strokeWidth = 3;
      opacity = 1;
    }

    const dx = x2 - x1;
    const dy = y2 - y1;
    const isVertical = Math.abs(dy) > Math.abs(dx);
    
    // Dynamic Bezier adjustments for long skips (like PlanGuard to MainDash)
    const stretch = Math.max(0.5, Math.min(0.8, Math.abs(dy) / 200));
    
    const cx1 = isVertical ? x1 : x1 + dx * stretch;
    const cy1 = isVertical ? y1 + dy * stretch : y1;
    const cx2 = isVertical ? x2 : x2 - dx * stretch;
    const cy2 = isVertical ? y2 - dy * stretch : y2;

    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;

    return (
      <g key={`edge-${i}`} style={{ transition: 'all 0.3s ease', opacity }}>
        <defs>
          <marker id={`arrow-${i}-${isHighlighted ? 'active' : 'idle'}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 L1.5,3 Z" fill={strokeColor} />
          </marker>
        </defs>
        <path
          d={`M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          markerEnd={`url(#arrow-${i}-${isHighlighted ? 'active' : 'idle'})`}
          strokeDasharray={isHighlighted ? "none" : "5,5"}
        />
        {e.label && (
          <g transform={`translate(${mx}, ${my})`}>
            <rect 
              x="-45" y="-11" width="90" height="22" 
              rx="11" fill="#FFFFFF" 
              stroke={strokeColor} strokeWidth="1.5"
            />
            <text 
              y="3.5"
              fill={isHighlighted ? "#0369A1" : "#475569"} 
              fontSize="9" 
              textAnchor="middle" 
              fontWeight="800"
              fontFamily="Inter, system-ui, sans-serif"
              style={{ pointerEvents: 'none' }}
            >
              {e.label}
            </text>
          </g>
        )}
      </g>
    );
  };

  const renderNode = (n) => {
    const cx = px(n.x);
    const cy = py(n.y);
    const cfg = typeConfig[n.type];
    const Icon = cfg.icon;
    
    const isHov = hovered === n.id;
    const isAct = active === n.id;
    
    let isFaded = false;
    if (active && !isAct) {
      const isConnected = edges.some(e => (e.from === active && e.to === n.id) || (e.to === active && e.from === n.id));
      if (!isConnected) isFaded = true;
    } else if (hovered && !isHov) {
      const isConnected = edges.some(e => (e.from === hovered && e.to === n.id) || (e.to === hovered && e.from === n.id));
      if (!isConnected) isFaded = true;
    }

    const transformClass = isHov || isAct ? "scale-105" : "scale-100";
    const zIndex = isHov || isAct ? 10 : 1;

    return (
      <foreignObject
        key={n.id}
        x={cx - nodeW / 2}
        y={cy - nodeH / 2}
        width={nodeW}
        height={nodeH}
        className={`overflow-visible transition-all duration-300 ease-out`}
        style={{ opacity: isFaded ? 0.3 : 1, zIndex }}
        onMouseEnter={() => setHovered(n.id)}
        onMouseLeave={() => setHovered(null)}
        onClick={() => setActive(active === n.id ? null : n.id)}
      >
        <div 
          className={`
            w-full h-full rounded-xl flex items-center p-3 cursor-pointer
            backdrop-blur-md border border-solid
            ${cfg.bg} ${cfg.border} ${isHov || isAct ? cfg.glow : 'shadow-sm'}
            ${transformClass} transition-transform duration-300
          `}
          style={{ boxSizing: 'border-box' }}
        >
          <div className={`mr-3 p-1.5 rounded-lg bg-white shadow-sm border border-slate-100 ${cfg.color}`}>
             <Icon size={16} strokeWidth={2.5} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[12px] font-bold text-slate-800 truncate tracking-wide leading-tight">{n.label}</h3>
            {n.sub && <p className="text-[10px] text-slate-500 truncate mt-0.5" title={n.sub}>{n.sub}</p>}
          </div>
          
          {(isAct || isHov) && (
            <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full bg-white border-2 ${cfg.border}`}>
               <div className={`w-full h-full rounded-full animate-pulse ${cfg.bg}`} />
            </div>
          )}
        </div>
      </foreignObject>
    );
  };

  const activeNode = active ? nodes[active] : null;
  const activeConnections = active ? edges.filter(e => e.from === active || e.to === active) : [];
  const ActiveNodeIcon = activeNode ? typeConfig[activeNode.type].icon : null;

  return (
    <div className="bg-slate-50 min-h-screen flex flex-col items-center p-8 font-sans selection:bg-sky-500/30">
      
      {/* Blueprint Header */}
      <div className="mb-8 w-full max-w-[1300px] flex justify-between items-end border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Database size={14} className="text-sky-600" />
            <span className="text-sky-600 text-[10px] font-black tracking-[0.3em] uppercase">Documented System Architecture Blueprint</span>
          </div>
          <h1 className="text-slate-900 text-3xl font-extrabold tracking-tight">
            Do-It Fitness State Machine
          </h1>
        </div>
        <div className="text-right flex flex-col items-end">
          <div className="flex gap-4 text-slate-500 text-xs font-mono">
             <span className="flex items-center gap-1"><Zap size={12}/> Complete Route Map</span>
             <span className="flex items-center gap-1"><Activity size={12}/> Guard-Driven Flow</span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-6 flex-wrap justify-center bg-white/80 p-3 rounded-xl border border-slate-200 shadow-sm backdrop-blur-sm">
        {Object.entries(typeConfig).map(([type, cfg]) => {
          const Icon = cfg.icon;
          return (
            <div key={type} className="flex items-center gap-2 px-2">
              <Icon size={14} className={cfg.color} />
              <span className="text-slate-600 text-[10px] font-bold uppercase tracking-wider">{type}</span>
            </div>
          )
        })}
      </div>

      {/* SVG Canvas Container */}
      <div className="relative w-full max-w-[1300px] rounded-2xl border border-slate-200 shadow-xl overflow-hidden bg-white">
        
        {/* Subtle dot grid background */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-40" 
          style={{ backgroundImage: 'radial-gradient(#CBD5E0 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        {/* Diagnostic HUD Panel */}
        <div 
          className={`absolute top-6 right-6 z-20 transition-all duration-500 ease-out transform ${active ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8 pointer-events-none'}`}
          style={{ width: '320px' }}
        >
          {activeNode && (
            <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-xl shadow-2xl overflow-hidden ring-1 ring-slate-900/5">
              <div className="bg-slate-50/90 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                 <div className="flex items-center gap-2">
                   <ActiveNodeIcon size={14} className={typeConfig[activeNode.type].color} />
                   <span className="text-[10px] text-slate-600 font-bold tracking-widest uppercase">Node Inspector</span>
                 </div>
                 <button onClick={() => setActive(null)} className="text-slate-400 hover:text-slate-600 transition-colors">✕</button>
              </div>
              
              <div className="p-5">
                <h3 className="text-slate-900 text-xl font-bold mb-1">{activeNode.label}</h3>
                <p className="text-slate-500 text-xs font-medium font-mono mb-5 border-l-2 border-slate-200 pl-2 break-all">{activeNode.sub || "Core Logical Process"}</p>
                
                <div className="space-y-5">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-2">Telemetry & State</div>
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-500 text-xs">Node Type</span>
                      <span className={`text-xs font-bold uppercase tracking-wider ${typeConfig[activeNode.type].color}`}>{activeNode.type}</span>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 flex items-center justify-between mt-2">
                      <span className="text-slate-500 text-xs">Architecture Note</span>
                      <span className="text-slate-700 text-xs font-mono">{activeNode.metrics}</span>
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-2">Guard & I/O Routing</div>
                    <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
                      {activeConnections.length === 0 ? (
                        <div className="text-slate-500 text-xs italic">Terminal node</div>
                      ) : activeConnections.map((e, i) => {
                        const isOutgoing = e.from === active;
                        const relatedNode = isOutgoing ? nodes[e.to] : nodes[e.from];
                        return (
                          <div key={i} className="flex flex-col gap-1 p-2.5 rounded-lg bg-white shadow-sm border border-slate-200">
                            <div className="flex items-center justify-between min-w-0">
                              <span className="flex items-center gap-2">
                                <span className={isOutgoing ? "text-sky-600" : "text-emerald-600"}>
                                  {isOutgoing ? "→" : "←"}
                                </span>
                                <span className="text-slate-700 text-xs font-bold truncate">
                                  {relatedNode?.label}
                                </span>
                              </span>
                            </div>
                            {e.label && (
                              <div className="pl-5 text-[10px] text-slate-500 font-mono flex items-center gap-1">
                                <Repeat size={10} className="text-slate-400"/> Condition: {e.label}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="block relative z-10" style={{ minHeight: '900px' }}>
          {/* Conceptual Layer Markers Aligned to the Document Flow */}
          {[
            { y: 2, label: "LAYER 0 // ENTRY & AUTHENTICATION" },
            { y: 16, label: "LAYER 1 // ONBOARDING GUARD & PROFILE DB" },
            { y: 26, label: "LAYER 2 // PLAN GUARD & GATEWAY DECISIONS" },
            { y: 39, label: "LAYER 3 // PAYMENT & SUBSCRIPTION STATE" },
            { y: 68, label: "LAYER 4 // MAIN DASHBOARD & INDEXED STACK" },
            { y: 84, label: "LAYER 5 // SECONDARY FLOWS & EXECUTION" },
          ].map((s, i) => (
            <g key={`marker-${i}`}>
              <line x1="0" y1={py(s.y)} x2={W} y2={py(s.y)} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4,4" />
              <rect x="40" y={py(s.y) - 10} width="280" height="20" fill="#FFFFFF" />
              <text x={40} y={py(s.y) + 3} fill="#64748B" fontSize="10" fontWeight="800" letterSpacing="0.1em" fontFamily="Inter, system-ui, sans-serif">
                {s.label}
              </text>
            </g>
          ))}

          {edges.map(renderEdge)}
          {Object.values(nodes).map(renderNode)}
        </svg>
      </div>

      <div className="mt-8 flex justify-between w-full max-w-[1300px] text-slate-400 text-[10px] font-mono uppercase tracking-widest">
        <span>© 2026 DO-IT ARCHITECTURE // CONFIDENTIAL</span>
        <span className="flex items-center gap-1"><Fingerprint size={12}/> Authenticated Session Guarded</span>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #CBD5E0; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94A3B8; }
      `}} />
    </div>
  );
}
