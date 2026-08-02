import { useState, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axios';
import { selectCurrentUser } from '../../store/slices/authSlice';

const QUICK_ACTIONS = [
  { label: '📝 Generate Quiz', prompt: 'Generate a 5-question quiz about React Hooks at medium difficulty' },
  { label: '🗺️ Career Roadmap', prompt: 'Create a 6-month roadmap for becoming a Full Stack Developer' },
  { label: '🎤 Interview Questions', prompt: 'Generate 10 technical interview questions for a React Developer role' },
  { label: '💡 Explain Async/Await', prompt: 'Explain async/await in JavaScript with a practical example' },
  { label: '📄 Review My Resume', prompt: 'What should a software developer resume include to pass ATS systems?' },
];

export default function AIAssistant() {
  const user = useSelector(selectCurrentUser);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `👋 Hi ${user?.firstName || 'there'}! I'm SkillSphere AI. I can help you learn concepts, generate quizzes, build career roadmaps, prep for interviews, and review your resume. What do you want to learn today?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // The full conversation stays in `messages` state so the user can scroll
  // back through everything, but we only send a recent window to the API —
  // that's all the model uses for context anyway (see MAX_CHAT_MESSAGES in
  // ai.routes.js), and sending the whole history on every turn would mean
  // an ever-growing request body as the conversation gets longer.
  const MAX_SENT_MESSAGES = 20;

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');
    const newMessages = [...messages, { role: 'user', content: msg }];
    setMessages(newMessages);
    setLoading(true);
    try {
      const apiMessages = newMessages
        .slice(-MAX_SENT_MESSAGES)
        .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));
      const { data } = await api.post('/ai/chat', { messages: apiMessages });
      setMessages(prev => [...prev, { role: 'assistant', content: data.data.reply }]);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'AI service unavailable. Check OPENAI_API_KEY.');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col h-screen text-white">
        <div className="border-b border-[#2E2E44] px-6 py-3.5 flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center text-sm">🤖</div>
          <div>
            <h1 className="font-semibold text-sm">SkillSphere AI</h1>
            <p className="text-xs text-gray-400">Powered by GPT-3.5 · Your personal learning companion</p>
          </div>
          <button onClick={() => setMessages([messages[0]])} className="ml-auto text-xs text-gray-400 hover:text-white border border-[#2E2E44] px-2.5 py-1 rounded-lg">
            🗑 Clear
          </button>
        </div>

        {/* Quick actions */}
        <div className="flex gap-2 px-4 pt-3 overflow-x-auto pb-2 shrink-0">
          {QUICK_ACTIONS.map(a => (
            <button key={a.label} onClick={() => sendMessage(a.prompt)}
              className="shrink-0 text-xs border border-[#2E2E44] text-gray-300 hover:border-primary hover:text-primary px-3 py-1.5 rounded-full whitespace-nowrap transition">
              {a.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${m.role === 'assistant' ? 'bg-gradient-to-br from-primary to-accent' : 'bg-[#2E2E44]'}`}>
                {m.role === 'assistant' ? '🤖' : (user?.firstName?.[0] || 'U')}
              </div>
              <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user' ? 'bg-primary text-white rounded-tr-sm' : 'bg-[#1E1E2E] border border-[#2E2E44] text-gray-200 rounded-tl-sm'
              }`}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs">🤖</div>
              <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl rounded-tl-sm px-4 py-3 text-gray-400 text-sm">
                <span className="animate-pulse">Thinking…</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-[#2E2E44] px-4 py-3 flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder="Ask me anything — concepts, code help, career advice…"
            rows={1}
            className="flex-1 bg-[#16161F] border border-[#2E2E44] rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-primary resize-none"
          />
          <button onClick={() => sendMessage()} disabled={loading || !input.trim()}
            className="bg-primary hover:bg-primary-dark text-white px-4 rounded-xl text-sm disabled:opacity-50 transition">
            ↗
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
