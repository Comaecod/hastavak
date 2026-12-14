/**
 * HASTAVAK - Header Component
 * ============================================================================
 * Displays the HASTAVAK logo, name, Devanagari text, and navigation links.
 */

import { useState } from "react";
import { NavLink } from "react-router-dom";

export default function Header() {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <header className="bg-navy-900 border-b border-white/10 px-4 py-3 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: HASTAVAK logo + name */}
          <div className="flex items-center gap-3">
            {!logoFailed ? (
              <img
                src="/hastavak_logo.png"
                alt="HASTAVAK logo"
                className="w-10 h-10 rounded-full border border-saffron-500/30 object-cover"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-saffron-500 flex items-center justify-center text-navy-900 font-bold text-xs shadow-lg">
                H
              </div>
            )}
            <div className="text-left">
              <div className="text-xl md:text-2xl font-extrabold text-white italic tracking-tight">
                hastavāk
              </div>
              <div className="text-[10px] text-saffron-400 font-medium tracking-wider">
                हस्तवाक्
              </div>
            </div>
          </div>

          {/* Right: Navigation */}
          <div className="flex flex-wrap items-center gap-2 md:gap-4">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `px-4 py-2 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-saffron-500 text-white shadow-lg shadow-saffron-500/30"
                    : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              Recognition
            </NavLink>
            <NavLink
              to="/train"
              className={({ isActive }) =>
                `px-4 py-2 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-saffron-500 text-white shadow-lg shadow-saffron-500/30"
                    : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              Train
            </NavLink>
            <NavLink
              to="/gestures"
              className={({ isActive }) =>
                `px-4 py-2 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-saffron-500 text-white shadow-lg shadow-saffron-500/30"
                    : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              Gestures
            </NavLink>
          </div>
        </div>
      </div>
    </header>
  );
}