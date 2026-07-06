/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import { UserSession, Team, Note } from './types';
import Auth from './components/Auth';
import TeamManager from './components/TeamManager';
import NoteList from './components/NoteList';
import NoteEditor from './components/NoteEditor';
import TeamChat from './components/TeamChat';
import Branding from './components/Branding';
import { LogOut, Terminal, Users, FileText, MessageSquare, Compass, Sparkles, CheckCircle } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTeam, setActiveTeam] = useState<Team | null>(null);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  
  // Tab views for mobile/responsive support
  const [activeTab, setActiveTab] = useState<'notes' | 'chat'>('notes');

  // Monitor Authentication State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          phoneNumber: firebaseUser.phoneNumber,
          displayName: firebaseUser.displayName,
        });
      } else {
        setUser(null);
        setActiveTeam(null);
        setSelectedNote(null);
      }
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  // Handle Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Error signing out:', err);
    }
  };

  // Render auth loading state
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-amber-950 flex flex-col justify-center items-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-mono text-orange-800 uppercase tracking-widest animate-pulse">
            Connecting to Not-IT network...
          </p>
        </div>
      </div>
    );
  }

  // Render Auth screen if not logged in
  if (!user) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-amber-950 flex flex-col font-sans selection:bg-orange-500/20 selection:text-orange-900 relative overflow-hidden">
      
      {/* Subtle Light Cream & Orange Glow Backgrounds */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-100/40 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-100/30 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-orange-50/50 rounded-full blur-[100px] pointer-events-none z-0"></div>

      {/* Top Futuristic Navigation Bar */}
      <header className="relative z-20 h-16 border-b border-orange-100 backdrop-blur-md bg-white/80 flex items-center justify-between px-6">
        
        {/* Left Brand Identity */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
            <span className="font-extrabold text-white text-lg">N</span>
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-amber-950">
              Not-IT <span className="text-[10px] uppercase tracking-[0.2em] text-orange-600 ml-1">Pro</span>
            </span>
            <div className="text-[8px] text-amber-800 font-mono mt-0.5 leading-none tracking-widest uppercase">
              Minimalist Workspace
            </div>
          </div>
        </div>

        {/* Middle/Active Session Profile */}
        <div className="hidden md:flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-orange-100 shadow-sm">
            <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
            <span className="text-xs font-medium text-amber-900 tracking-wide">
              {user.email || user.phoneNumber || user.displayName || 'Active Node'}
            </span>
          </div>
          {activeTeam && (
            <div className="flex items-center gap-1.5 bg-orange-50 border border-orange-200/50 px-3 py-1.5 rounded-full text-orange-700 shadow-sm">
              <Users className="w-3.5 h-3.5 text-orange-500" />
              <span className="font-semibold truncate max-w-[120px]">{activeTeam.name}</span>
            </div>
          )}
        </div>

        {/* Right Logout Control */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-orange-150 hover:border-red-200 bg-white hover:bg-red-50 text-xs text-amber-900 hover:text-red-600 font-mono transition-all duration-300 cursor-pointer shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Terminate Session</span>
          </button>
        </div>
      </header>

      {/* Main Container Stage */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Team Configuration Segment */}
        <TeamManager user={user} activeTeam={activeTeam} setActiveTeam={setActiveTeam} />

        {/* Main Collaborative Segment */}
        {activeTeam && (
          <div className="space-y-4">
            
            {/* Desktop split workspace or Mobile toggled views */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left stage (Notes Catalog & Note editor) - taking up 8 columns */}
              <div className="lg:col-span-8 space-y-6">
                
                {selectedNote ? (
                  /* Active Live Note Collaboration Editor */
                  <NoteEditor 
                    user={user} 
                    noteId={selectedNote.id} 
                    onClose={() => setSelectedNote(null)} 
                  />
                ) : (
                  /* Note catalog list */
                  <div className="rounded-3xl bg-white border border-orange-100 p-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-orange-100 pb-4 mb-5">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-orange-500" />
                        <h2 className="text-md font-bold tracking-wider text-amber-950 uppercase font-sans">
                          Team Notes Library
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono bg-orange-50 border border-orange-100 text-orange-600 px-2.5 py-0.5 rounded-full uppercase font-medium">
                        Real-time updates active
                      </span>
                    </div>

                    <NoteList 
                      user={user} 
                      activeTeam={activeTeam} 
                      onSelectNote={setSelectedNote} 
                      activeNoteId={selectedNote?.id || null} 
                    />
                  </div>
                )}
              </div>

              {/* Right stage (Team communication channel) - taking up 4 columns */}
              <div className="lg:col-span-4">
                <TeamChat user={user} activeTeam={activeTeam} />
              </div>

            </div>
          </div>
        )}

        {/* Informational Guidance if Team is not set up */}
        {!activeTeam && (
          <div className="max-w-2xl mx-auto border border-orange-100 rounded-3xl bg-white p-8 text-center relative overflow-hidden shadow-sm">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-orange-400 via-orange-600 to-transparent" />
            <div className="absolute -top-12 -right-12 w-24 h-24 bg-orange-100/40 rounded-full blur-2xl" />
            
            <div className="space-y-4">
              <div className="inline-flex items-center justify-center p-3 bg-[#FAF7F2] border border-orange-100 rounded-2xl text-orange-500">
                <Compass className="w-6 h-6 animate-spin-slow" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-md font-bold text-amber-950 uppercase tracking-widest font-sans">
                  WORKSPACE DIRECTIVE
                </h2>
                <p className="text-xs text-amber-800 leading-relaxed font-mono max-w-md mx-auto">
                  To open the shared notes library, collaborate on text blocks, and engage in real-time chat, you must first create a fresh team workspace or join your teammates' workspace above.
                </p>
              </div>

              <div className="pt-4 grid grid-cols-2 gap-3 text-left font-mono max-w-sm mx-auto">
                <div className="p-3 border border-orange-100 rounded-xl bg-[#FAF7F2]/50 text-center">
                  <div className="text-lg font-bold text-orange-600">01</div>
                  <div className="text-[9px] text-amber-850 uppercase tracking-wider mt-0.5">Mobile & Email Auth</div>
                </div>
                <div className="p-3 border border-orange-100 rounded-xl bg-[#FAF7F2]/50 text-center">
                  <div className="text-lg font-bold text-orange-500">02</div>
                  <div className="text-[9px] text-amber-850 uppercase tracking-wider mt-0.5">Real-time Sync</div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Sleek Enterprise Bottom Footer */}
      <footer className="relative z-10 h-14 px-8 flex items-center justify-between bg-white border-t border-orange-100 text-amber-900/60 shadow-inner">
        <div className="flex items-center gap-4 text-[10px] font-medium text-amber-900/70 tracking-wider uppercase">
          <span>© 2026 Not-IT Systems</span>
          <span className="text-orange-200">|</span>
          <span className="flex items-center gap-1">
            Proudly Made with <span className="text-orange-600">❤</span> by <span className="text-amber-900/70">Google</span>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <span className="text-[10px] text-amber-800 font-bold uppercase">System Nominal</span>
          </div>
          <div className="text-[10px] text-amber-800/70 italic">Minimalist Creative Lab</div>
        </div>
      </footer>

    </div>
  );
}
