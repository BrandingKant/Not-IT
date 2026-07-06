import { useState, useEffect, FormEvent } from 'react';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  updateDoc, 
  doc, 
  arrayUnion, 
  onSnapshot,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { Team, UserSession } from '../types';
import { Users, Plus, ShieldAlert, Check, Copy, ArrowRight, LogOut, Terminal, Sparkles } from 'lucide-react';

interface TeamManagerProps {
  user: UserSession;
  activeTeam: Team | null;
  setActiveTeam: (team: Team | null) => void;
}

export default function TeamManager({ user, activeTeam, setActiveTeam }: TeamManagerProps) {
  const [teamName, setTeamName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // User identifier is email first, then phone number, then displayName, then uid
  const userIdentifier = user.email || user.phoneNumber || user.displayName || user.uid;

  // Listen to all teams where this user is a member
  useEffect(() => {
    if (!userIdentifier) return;

    const q = query(
      collection(db, 'teams'),
      where('members', 'array-contains', userIdentifier)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const teams: Team[] = [];
      snapshot.forEach((doc) => {
        teams.push({ id: doc.id, ...doc.data() } as Team);
      });
      setMyTeams(teams);
      
      // If we have an active team, sync it with the latest data from database
      if (activeTeam) {
        const updatedActive = teams.find(t => t.id === activeTeam.id);
        if (updatedActive) {
          setActiveTeam(updatedActive);
        }
      }
    }, (err) => {
      console.error("Error listening to teams:", err);
    });

    return () => unsubscribe();
  }, [userIdentifier, activeTeam?.id]);

  // Generate a random unique 6-character team code
  const generateTeamCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  // Create a new team
  const handleCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) return;

    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const code = generateTeamCode();
      const teamData = {
        name: teamName.trim(),
        code: code,
        createdById: user.uid,
        createdByEmail: user.email || user.phoneNumber || user.displayName || 'Anonymous',
        members: [userIdentifier],
        createdAt: Timestamp.now()
      };

      const docRef = await addDoc(collection(db, 'teams'), teamData);
      const newTeam = { id: docRef.id, ...teamData } as Team;
      
      setActiveTeam(newTeam);
      setTeamName('');
      setSuccess(`Team "${teamData.name}" created successfully! Code: ${code}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to create team. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // Join an existing team
  const handleJoinTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;

    setError(null);
    setSuccess(null);
    setLoading(true);

    const formattedCode = joinCode.trim().toUpperCase();

    try {
      const q = query(collection(db, 'teams'), where('code', '==', formattedCode));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error('Invalid Team Code. Please verify with your team leader.');
      }

      const teamDoc = querySnapshot.docs[0];
      const teamId = teamDoc.id;
      const teamData = teamDoc.data() as Omit<Team, 'id'>;

      if (teamData.members.includes(userIdentifier)) {
        setActiveTeam({ id: teamId, ...teamData } as Team);
        setSuccess(`You are already a member of "${teamData.name}". Opened team.`);
        setJoinCode('');
        setLoading(false);
        return;
      }

      // Add user as a member
      const teamDocRef = doc(db, 'teams', teamId);
      await updateDoc(teamDocRef, {
        members: arrayUnion(userIdentifier)
      });

      const updatedTeam = {
        id: teamId,
        ...teamData,
        members: [...teamData.members, userIdentifier]
      } as Team;

      setActiveTeam(updatedTeam);
      setJoinCode('');
      setSuccess(`Successfully joined team "${teamData.name}"!`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to join team.');
    } finally {
      setLoading(false);
    }
  };

  // Copy team code to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Active Team Panel */}
      {activeTeam ? (
        <div className="rounded-3xl bg-white border border-orange-100 p-6 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-50/30 rounded-full blur-2xl" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Users className="w-5 h-5 text-orange-500" />
                <h2 className="text-lg font-bold text-amber-950 font-sans tracking-tight">
                  {activeTeam.name}
                </h2>
                <span className="text-[10px] font-mono bg-orange-50 text-orange-600 border border-orange-200/50 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Active Workspace
                </span>
              </div>
              <div className="text-xs text-amber-800/80 font-mono flex items-center gap-2">
                Join Code: 
                <span className="text-amber-950 font-bold tracking-wider select-all bg-[#FAF7F2] px-2 py-0.5 rounded border border-orange-100">
                  {activeTeam.code}
                </span>
                <button 
                  onClick={() => copyToClipboard(activeTeam.code)}
                  className="p-1 rounded bg-white border border-orange-100 hover:bg-orange-50 text-amber-900 transition-all cursor-pointer shadow-xs"
                  title="Copy Join Code"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end md:self-auto">
              <button
                onClick={() => setActiveTeam(null)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-orange-150 hover:border-orange-200 bg-white hover:bg-orange-50 text-xs text-amber-950 font-mono transition-all cursor-pointer shadow-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Team</span>
              </button>
            </div>
          </div>

          {/* Members List */}
          <div className="mt-4 pt-4 border-t border-orange-100">
            <h4 className="text-[10px] font-mono uppercase tracking-widest text-amber-800/60 mb-2">
              Team Members ({activeTeam.members.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {activeTeam.members.map((member, idx) => (
                <div 
                  key={idx}
                  className={`text-xs px-2.5 py-1 rounded-lg border font-mono flex items-center gap-1.5 ${
                    member === userIdentifier 
                      ? 'bg-orange-50 border-orange-200/50 text-orange-700' 
                      : 'bg-[#FAF7F2] border-orange-100 text-amber-900/80'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                  <span>{member.length > 25 ? `${member.slice(0, 22)}...` : member}</span>
                  {member === userIdentifier && <span className="text-[9px] font-semibold text-orange-600/80">(You)</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Team Selection Interface (Create or Join) */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Create a Team */}
          <div className="rounded-3xl bg-white border border-orange-100 p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-24 h-24 bg-orange-50/30 rounded-full blur-2xl" />
            
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-orange-500" />
                <h3 className="text-md font-bold text-amber-950 font-sans uppercase tracking-wider">
                  Create a Team
                </h3>
              </div>
              <p className="text-xs text-amber-800/80 leading-relaxed font-mono">
                Initiate a new collaborative workspace. You will get a 6-digit security code to share with your teammates.
              </p>

              <form onSubmit={handleCreateTeam} className="space-y-3">
                <div className="space-y-1">
                  <input
                    type="text"
                    required
                    maxLength={30}
                    placeholder="e.g. Frontend Squad, Design Squad"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !teamName.trim()}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition-all duration-300 disabled:opacity-50 cursor-pointer"
                >
                  <span>Create Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Join a Team */}
          <div className="rounded-3xl bg-white border border-orange-100 p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50/30 rounded-full blur-2xl" />
            
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-600" />
                <h3 className="text-md font-bold text-amber-950 font-sans uppercase tracking-wider">
                  Join Team Workspace
                </h3>
              </div>
              <p className="text-xs text-amber-800/80 leading-relaxed font-mono">
                Join an existing workspace. Ask your teammates for their unique 6-digit workspace access code.
              </p>

              <form onSubmit={handleJoinTeam} className="space-y-3">
                <div className="space-y-1">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Enter 6-digit Code (e.g. HJ29S1)"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-mono tracking-widest text-center"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !joinCode.trim()}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs transition-all duration-300 disabled:opacity-50 cursor-pointer"
                >
                  <span>Access Workspace</span>
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Action Notifications */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-mono">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 text-xs font-mono">
          <Check className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Workspace Quick-Selector */}
      {!activeTeam && myTeams.length > 0 && (
        <div className="rounded-3xl bg-white border border-orange-100 p-5 font-mono shadow-sm">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-amber-800/60 mb-3">
            <Terminal className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
            <span>Authorized Workspaces ({myTeams.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {myTeams.map((team) => (
              <button
                key={team.id}
                onClick={() => setActiveTeam(team)}
                className="flex items-center justify-between p-3.5 rounded-xl border border-orange-100 hover:border-orange-200 bg-[#FAF7F2] hover:bg-orange-50/50 text-left transition-all group cursor-pointer"
              >
                <div>
                  <h4 className="text-xs font-semibold text-amber-950 group-hover:text-orange-600 transition-colors">
                    {team.name}
                  </h4>
                  <p className="text-[10px] text-amber-850 mt-0.5">
                    {team.members.length} members // {team.code}
                  </p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-amber-800/60 group-hover:text-orange-600 transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* If user doesn't belong to any team, display an encouraging notice */}
      {!activeTeam && myTeams.length === 0 && (
        <div className="flex flex-col items-center justify-center p-8 border border-orange-100 rounded-3xl bg-white text-center space-y-3 shadow-sm">
          <div className="p-3 bg-[#FAF7F2] border border-orange-100 rounded-2xl text-orange-500">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-amber-950 font-mono">No Workspace Loaded</h4>
            <p className="text-xs text-amber-800/80 max-w-sm mx-auto font-mono leading-relaxed">
              Create a fresh workspace or enter an existing 6-digit code above to start collaborating mutually in real time.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
