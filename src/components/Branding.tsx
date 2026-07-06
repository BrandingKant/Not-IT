import { Sparkles, Terminal } from 'lucide-react';

export default function Branding({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center p-4 border border-orange-100 rounded-2xl bg-white shadow-sm">
        <div className="flex items-center gap-1.5 text-xs text-amber-900/80 font-mono">
          <span>Made with</span>
          <span className="text-orange-600 font-bold tracking-wider">Google</span>
          <Sparkles className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
        </div>
        <div className="text-[10px] text-amber-800/70 font-mono mt-1">
          Minimalist Workspace for Collaborative Teams
        </div>
      </div>
    );
  }

  return (
    <div className="relative group overflow-hidden border border-orange-100 rounded-3xl bg-white p-6 shadow-sm">
      {/* Decorative orange/amber line */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-orange-400 via-orange-500 to-amber-400" />
      <div className="absolute -top-12 -right-12 w-24 h-24 bg-orange-100/50 rounded-full blur-2xl" />
      
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-orange-100 text-orange-600">
            <Terminal className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-wide text-amber-950 font-sans uppercase">
              Not-IT Collaborative Workspace
            </h3>
            <p className="text-xs text-amber-800/80 font-mono">
              v1.0.0 // STABLE NETWORK
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end text-right">
          <div className="flex items-center gap-1 text-sm font-mono text-amber-950">
            <span>Powered by</span>
            <span className="text-orange-600 font-bold tracking-wider">Google Cloud</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block ml-1" />
          </div>
          <div className="text-xs text-amber-800/80 font-mono mt-0.5">
            Pure & Minimal design
          </div>
        </div>
      </div>
    </div>
  );
}
