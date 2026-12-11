import { useState } from "react";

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
                src="/hastavak-logo.svg"
                alt="HASTAVAK logo"
                className="w-10 h-10"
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
                Ābhā
              </div>
            </div>
          </div>

          {/* Right: School name + CBSE */}
          <div className="hidden md:block text-right text-xs md:text-sm">
            <div className="text-white font-semibold leading-tight">
              Sri Kanchi Kamakoti Sankara Vidyalaya, Podili
            </div>
            <div className="text-white/60 text-[10px] leading-tight">
              CBSE Affiliation No: 130803
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
