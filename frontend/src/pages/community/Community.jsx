import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import Navbar from '../../components/Navbar';
import api from '../../api/axios';
import { selectCurrentUser } from '../../store/slices/authSlice';

const POPULAR_TAGS = ['react', 'python', 'javascript', 'system-design', 'dsa', 'nodejs', 'aws', 'career', 'interview'];

export default function Community() {
  const user = useSelector(selectCurrentUser);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newPost, setNewPost] = useState({ title: '', content: '', tags: '' });
  const [submitting, setSubmitting] = useState(false);
  const [openPost, setOpenPost] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = { limit: 20 };
      if (search) params.search = search;
      if (tag) params.tag = tag;
      const { data } = await api.get('/community', { params });
      setPosts(data.data.posts);
      setTotal(data.data.pagination.total);
    } catch { toast.error('Failed to load posts'); }
    finally { setLoading(false); }
  };

  // Debounce so typing in the search box doesn't fire a $text search query
  // on every keystroke — matches the same pattern already used in
  // Courses.jsx and Jobs.jsx.
  useEffect(() => {
    const timeout = setTimeout(() => { fetchPosts(); }, 400);
    return () => clearTimeout(timeout);
  }, [search, tag]);

  const openDetail = async (postId) => {
    try {
      const { data } = await api.get(`/community/${postId}`);
      setOpenPost(data.data.post);
    } catch { toast.error('Failed to load post'); }
  };

  const submitPost = async () => {
    if (!newPost.title || !newPost.content) { toast.error('Title and content are required'); return; }
    setSubmitting(true);
    try {
      const { data } = await api.post('/community', {
        title: newPost.title,
        content: newPost.content,
        tags: newPost.tags.split(',').map(t => t.trim()).filter(Boolean),
      });
      setPosts(prev => [data.data.post, ...prev]);
      setNewPost({ title: '', content: '', tags: '' });
      setShowNew(false);
      toast.success('Post created!');
    } catch { toast.error('Failed to create post'); }
    finally { setSubmitting(false); }
  };

  const submitReply = async () => {
    if (!replyText.trim()) return;
    setReplyLoading(true);
    try {
      await api.post(`/community/${openPost._id}/reply`, { content: replyText });
      const { data } = await api.get(`/community/${openPost._id}`);
      setOpenPost(data.data.post);
      setReplyText('');
      toast.success('Reply added!');
    } catch { toast.error('Failed to add reply'); }
    finally { setReplyLoading(false); }
  };

  const toggleLike = async (postId) => {
    if (!user) { toast.error('Login to like posts'); return; }
    try {
      await api.post(`/community/${postId}/like`);
      fetchPosts();
    } catch {}
  };

  const timeAgo = (date) => {
    const s = Math.floor((new Date() - new Date(date)) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Community 👥</h1>
            <p className="text-gray-400 text-sm">{total} discussions · Ask, share, grow together</p>
          </div>
          {user && (
            <button onClick={() => setShowNew(!showNew)}
              className="bg-primary hover:bg-primary-dark text-white px-5 py-2 rounded-xl text-sm">
              + New Post
            </button>
          )}
        </div>

        {/* New post form */}
        {showNew && (
          <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-5 mb-6">
            <h2 className="font-semibold mb-3">Create a Post</h2>
            <input value={newPost.title} onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))}
              className="w-full bg-[#16161F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm mb-3 outline-none focus:border-primary"
              placeholder="Post title…" />
            <textarea value={newPost.content} onChange={e => setNewPost(p => ({ ...p, content: e.target.value }))}
              rows={4} className="w-full bg-[#16161F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm mb-3 outline-none focus:border-primary resize-none"
              placeholder="Share your question or insight…" />
            <input value={newPost.tags} onChange={e => setNewPost(p => ({ ...p, tags: e.target.value }))}
              className="w-full bg-[#16161F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm mb-3 outline-none focus:border-primary"
              placeholder="Tags (comma-separated, e.g. react, javascript)" />
            <div className="flex gap-2">
              <button onClick={submitPost} disabled={submitting}
                className="bg-primary text-white px-5 py-2 rounded-xl text-sm disabled:opacity-60">
                {submitting ? 'Posting…' : 'Post'}
              </button>
              <button onClick={() => setShowNew(false)} className="text-gray-400 hover:text-white text-sm px-4">Cancel</button>
            </div>
          </div>
        )}

        <div className="flex gap-6">
          {/* Post list */}
          <div className="flex-1 min-w-0">
            <div className="flex gap-2 mb-4">
              <input value={search} onChange={e => setSearch(e.target.value)}
                className="flex-1 bg-[#1E1E2E] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm outline-none focus:border-primary"
                placeholder="🔍 Search posts…" />
            </div>

            {loading && <p className="text-gray-400 text-sm">Loading…</p>}

            <div className="flex flex-col gap-3">
              {posts.map(post => (
                <div key={post._id}
                  onClick={() => openDetail(post._id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(post._id); } }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open post: ${post.title}`}
                  className="bg-[#1E1E2E] border border-[#2E2E44] hover:border-primary rounded-2xl p-4 cursor-pointer transition">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold shrink-0">
                      {post.author?.firstName?.[0]}{post.author?.lastName?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs text-gray-400">{post.author?.firstName} {post.author?.lastName}</span>
                        <span className="text-xs text-gray-600">· {timeAgo(post.createdAt)}</span>
                        {post.isSolved && <span className="text-xs bg-[#0A3D2C] text-[#34D399] px-2 py-0.5 rounded-full">✓ Solved</span>}
                      </div>
                      <h3 className="font-semibold text-sm mb-2">{post.title}</h3>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {post.tags?.map(t => (
                          <span key={t} className="text-xs bg-[#16161F] border border-[#2E2E44] px-2 py-0.5 rounded-full text-gray-400">#{t}</span>
                        ))}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>❤️ {post.likes?.length || 0}</span>
                        <span>💬 {post.repliesCount || 0} replies</span>
                        <span>👁 {post.views} views</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {!loading && posts.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <div className="text-3xl mb-2">🤔</div>
                <p>No posts yet. Be the first to start a discussion!</p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="w-48 shrink-0 hidden lg:block">
            <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl p-4">
              <div className="font-semibold text-sm mb-3">Popular Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_TAGS.map(t => (
                  <button key={t} onClick={() => setTag(tag === t ? '' : t)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition ${tag === t ? 'bg-primary border-primary text-white' : 'border-[#2E2E44] text-gray-400 hover:text-white'}`}>
                    #{t}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* Post detail modal */}
        {openPost && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setOpenPost(null)}>
            <div className="bg-[#1E1E2E] border border-[#2E2E44] rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-[#2E2E44]">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-bold text-lg">{openPost.title}</h2>
                  <button onClick={() => setOpenPost(null)} aria-label="Close post" className="text-gray-400 hover:text-white text-xl shrink-0">✕</button>
                </div>
                <p className="text-gray-300 text-sm mt-3 leading-relaxed">{openPost.content}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {openPost.tags?.map(t => (
                    <span key={t} className="text-xs bg-[#16161F] border border-[#2E2E44] px-2 py-0.5 rounded-full text-gray-400">#{t}</span>
                  ))}
                </div>
                <button onClick={() => toggleLike(openPost._id)}
                  className="mt-3 text-xs border border-[#2E2E44] hover:border-primary text-gray-400 hover:text-primary px-3 py-1.5 rounded-lg transition">
                  ❤️ {openPost.likes?.length || 0} likes
                </button>
              </div>

              <div className="p-6">
                <h3 className="font-semibold text-sm mb-4">{openPost.replies?.length || 0} Replies</h3>
                {openPost.replies?.map((r, i) => (
                  <div key={i} className="flex gap-3 mb-4 pb-4 border-b border-[#16161F] last:border-0">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-xs font-bold shrink-0">
                      {r.author?.firstName?.[0]}
                    </div>
                    <div>
                      <span className="text-xs text-gray-400">{r.author?.firstName} {r.author?.lastName} · {timeAgo(r.createdAt)}</span>
                      <p className="text-sm text-gray-300 mt-1">{r.content}</p>
                    </div>
                  </div>
                ))}

                {user && (
                  <div className="flex gap-2 mt-4">
                    <input value={replyText} onChange={e => setReplyText(e.target.value)}
                      className="flex-1 bg-[#16161F] border border-[#2E2E44] rounded-xl px-3 py-2 text-sm outline-none focus:border-primary"
                      placeholder="Write a reply…"
                      onKeyDown={e => e.key === 'Enter' && submitReply()} />
                    <button onClick={submitReply} disabled={replyLoading || !replyText.trim()}
                      className="bg-primary text-white px-4 rounded-xl text-sm disabled:opacity-60">
                      {replyLoading ? '…' : '↗'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
