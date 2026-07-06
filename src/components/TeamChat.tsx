import { useState, useEffect, useRef, FormEvent } from 'react';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  Timestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Team, TeamMessage, UserSession } from '../types';
import { MessageSquare, Send, Terminal, ShieldAlert } from 'lucide-react';

interface TeamChatProps {
  user: UserSession;
  activeTeam: Team;
}

export default function TeamChat({ user, activeTeam }: TeamChatProps) {
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const userIdentifierName = user.displayName || user.email || user.phoneNumber || 'Anonymous';

  // Listen to messages for this specific team
  useEffect(() => {
    if (!activeTeam?.id) return;

    setLoading(true);
    // Grab the last 50 messages, ordered by createdAt
    const q = query(
      collection(db, 'team_messages'),
      where('teamId', '==', activeTeam.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedMsgs: TeamMessage[] = [];
      snapshot.forEach((doc) => {
        fetchedMsgs.push({ id: doc.id, ...doc.data() } as TeamMessage);
      });

      // Sort in-memory to avoid compound index errors
      const sortedMsgs = fetchedMsgs.sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return aTime - bTime;
      });

      setMessages(sortedMsgs);
      setLoading(false);
      
      // Scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (err) => {
      console.error("Error listening to team chat:", err);
      setError("Failed to stream chat data.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeTeam.id]);

  // Handle message submission
  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const messageToSend = inputText.trim();
    setInputText('');
    setError(null);

    try {
      await addDoc(collection(db, 'team_messages'), {
        senderId: user.uid,
        senderName: userIdentifierName,
        text: messageToSend,
        teamId: activeTeam.id,
        createdAt: Timestamp.now()
      });
    } catch (err: any) {
      console.error("Error sending message:", err);
      setError("Message transmission failure.");
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-orange-100 overflow-hidden shadow-sm flex flex-col h-[600px]">
      
      {/* Chat Header */}
      <div className="p-4 border-b border-orange-100 bg-[#FAF7F2] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-orange-500" />
          <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider font-sans">
            Team Communications Channel
          </h3>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[9px] text-amber-800/60">
          <Terminal className="w-3 h-3 text-orange-500" />
          <span>SYS_FEED_ACTIVE</span>
        </div>
      </div>

      {/* Message Feed Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-orange-50/[0.04]">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-[10px] text-amber-800 font-mono">Syncing messaging link...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-amber-800 space-y-1">
            <p className="text-xs font-semibold font-sans">No Communications Found</p>
            <p className="text-[10px] font-mono max-w-[180px] mx-auto leading-normal">
              Type a message below to broadcast task updates to your active team members.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === user.uid;

            return (
              <div 
                key={msg.id} 
                className={`flex flex-col max-w-[85%] ${isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}
              >
                {/* Sender Identity */}
                <span className="text-[9px] font-mono text-amber-800/60 mb-1">
                  {msg.senderName} // {msg.createdAt ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}
                </span>
                
                {/* Message Bubble */}
                <div 
                  className={`text-xs px-3.5 py-2.5 rounded-2xl font-mono leading-relaxed break-words shadow-2xs ${
                    isMe 
                      ? 'bg-orange-500 text-white font-semibold rounded-tr-none' 
                      : 'bg-[#FAF7F2] border border-orange-100 text-amber-950 rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error notification */}
      {error && (
        <div className="px-4 py-2 bg-red-50 border-t border-red-100 text-red-600 text-[10px] font-mono flex items-center gap-1.5 shrink-0">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Input Message Form */}
      <form onSubmit={handleSendMessage} className="p-3 border-t border-orange-100 bg-[#FAF7F2] flex gap-2 shrink-0">
        <input
          type="text"
          maxLength={500}
          placeholder="Send a team message..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 px-3 py-2 rounded-xl border border-orange-200 bg-white text-amber-950 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500 font-mono placeholder-amber-800/40"
        />
        <button
          type="submit"
          disabled={!inputText.trim()}
          className="p-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition-all disabled:opacity-40 shrink-0 cursor-pointer shadow-sm"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

    </div>
  );
}
