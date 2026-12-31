import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Send, MessageSquare, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Conversation, Message } from '../types';

export function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeQuoteId, setActiveQuoteId] = useState<number | null>(
    searchParams.get('quote') ? Number(searchParams.get('quote')) : null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;
    api<Conversation[]>('/api/conversations')
      .then((list) => {
        setConversations(list);
        if (!activeQuoteId && list.length > 0) {
          setActiveQuoteId(list[0].quote_id);
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || !activeQuoteId) return;
    const fetchMsgs = () => {
      api<Message[]>(`/api/conversations/${activeQuoteId}/messages`)
        .then(setMessages)
        .catch(() => {});
    };
    fetchMsgs();
    const timer = setInterval(fetchMsgs, 5000);
    return () => clearInterval(timer);
  }, [user, activeQuoteId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuoteId || !draft.trim()) return;
    setSending(true);
    try {
      const created = await api<Message>(`/api/conversations/${activeQuoteId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setMessages((prev) => [...prev, created]);
      setDraft('');
      setConversations((prev) =>
        prev.map((c) =>
          c.quote_id === activeQuoteId ? { ...c, last_message: created.body } : c
        )
      );
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl border border-slate-200 p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
            Sign in to view your messages
          </h1>
          <Link
            to="/login"
            className="inline-block mt-4 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
          >
            Log In
          </Link>
        </div>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.quote_id === activeQuoteId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-2xl font-extrabold text-slate-900 mb-5">Messages</h1>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px] shadow-sm">
        {/* Conversations List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50/50 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No conversations yet. Messages start once a pro sends a quote on a request.
            </div>
          ) : (
            conversations.map((c) => {
              const selected = c.quote_id === activeQuoteId;
              return (
                <button
                  key={c.quote_id}
                  type="button"
                  onClick={() => {
                    setActiveQuoteId(c.quote_id);
                    setSearchParams({ quote: String(c.quote_id) });
                  }}
                  className={`w-full text-left p-4 border-b border-slate-100 transition-colors cursor-pointer flex items-start gap-3 ${
                    selected ? 'bg-blue-50/80' : 'hover:bg-white'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-xl text-white font-bold text-xs flex items-center justify-center shrink-0"
                    style={{ backgroundColor: c.counterpart_color || '#2563eb' }}
                  >
                    {c.counterpart_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900 truncate">
                        {c.counterpart_name}
                      </span>
                      {c.quote_status === 'accepted' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs font-medium text-blue-600 truncate">
                      {c.request_title}
                    </div>
                    <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {c.last_message || c.price_estimate}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active Chat Pane */}
        <div className="md:col-span-8 flex flex-col h-[560px]">
          {activeConv ? (
            <>
              <div className="p-4 sm:px-6 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
                <div>
                  <div className="font-display font-bold text-slate-900">
                    {activeConv.counterpart_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {activeConv.request_title} • Quote:{' '}
                    <strong className="text-slate-800">{activeConv.price_estimate}</strong>
                  </div>
                </div>
                {activeConv.pro_id && (
                  <Link
                    to={`/pros/${activeConv.pro_id}`}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View Profile →
                  </Link>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/40">
                {messages.map((m) => {
                  const mine = m.sender_user_id === user.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {!mine && (
                          <div className="text-[11px] font-bold text-slate-500 mb-0.5">
                            {m.sender_name}
                          </div>
                        )}
                        <div>{m.body}</div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200 bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              Select a conversation to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
