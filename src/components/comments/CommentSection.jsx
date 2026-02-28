import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import { Send, UserCircle2, Loader2, AlertCircle, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const CommentSection = ({ legendId }) => {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [session, setSession] = useState(null);
    const [userProfile, setUserProfile] = useState(null);

    useEffect(() => {
        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            setSession(session);
            if (session) fetchProfile(session.user.id);
        };

        checkSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            if (session) fetchProfile(session.user.id);
            else setUserProfile(null);
        });

        if (legendId) fetchComments();

        return () => subscription.unsubscribe();
    }, [legendId]);

    const fetchProfile = async (userId) => {
        const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
        if (data) setUserProfile(data);
    };

    const fetchComments = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const { data, error } = await supabase
                .from('comments')
                .select('*, profiles(display_name)')
                .eq('legend_id', legendId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setComments(data || []);
        } catch (err) {
            // Error is handled by UI
            setError('The folklore scrolls are currently unreadable. Please try again later.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        try {
            setIsSubmitting(true);

            const { data, error } = await supabase
                .from('comments')
                .insert([
                    {
                        legend_id: legendId,
                        content: newComment,
                        user_id: session?.user?.id
                    }
                ])
                .select('*, profiles(display_name)');

            if (error) throw error;

            if (data) {
                setComments([data[0], ...comments]);
                setNewComment('');
                setError(null);
            }
        } catch (err) {
            // Error handled by UI
            setError('Your inscription failed to etched into the scroll.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteComment = async (id) => {
        if (!window.confirm('Are you sure you want to remove this scroll fragment?')) return;

        try {
            const { error: deleteError } = await supabase.from('comments').delete().eq('id', id);
            if (deleteError) throw deleteError;
            setComments(comments.filter(c => c.id !== id));
        } catch (err) {
            // Error handled by UI
            setError('The scroll fragment could not be removed at this time.');
        }
    };

    return (
        <div className="max-w-4xl mx-auto mt-16 pb-20">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-3xl font-serif text-zinc-100 flex items-center">
                    Scholar's Notes
                    <span className="ml-3 px-2.5 py-0.5 rounded-full text-xs font-sans bg-arabian-gold/10 text-arabian-gold border border-arabian-gold/20">
                        {comments.length}
                    </span>
                </h3>
                <div className="h-px bg-gradient-to-r from-white/10 to-transparent flex-grow ml-6" />
            </div>

            {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-950/30 border border-red-900/50 flex items-start text-red-200">
                    <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {/* Comment Form */}
            <div className="glass-panel rounded-2xl p-6 mb-10 border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-jinn-green/5 rounded-full blur-[50px] pointer-events-none" />

                {session ? (
                    <form onSubmit={handleSubmit} className="relative z-10">
                        <div className="flex flex-col sm:flex-row gap-4 mb-4">
                            <div className="flex-shrink-0">
                                <div className="h-10 w-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-arabian-gold">
                                    <UserCircle2 className="w-6 h-6" />
                                </div>
                            </div>
                            <div className="flex-grow space-y-4">
                                <textarea
                                    placeholder="Share your interpretations or ancient findings about this legend..."
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    required
                                    rows={3}
                                    className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-arabian-gold/50 focus:border-arabian-gold/50 transition-all resize-none"
                                />
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={isSubmitting || !newComment.trim()}
                                        className="inline-flex items-center px-6 py-2.5 rounded-xl bg-arabian-gold/10 text-arabian-gold border border-arabian-gold/20 hover:bg-arabian-gold hover:text-midnight hover:shadow-[0_0_15px_rgba(251,191,36,0.3)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
                                    >
                                        {isSubmitting ? (
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        ) : (
                                            <Send className="w-4 h-4 mr-2" />
                                        )}
                                        {isSubmitting ? 'Inscribing...' : 'Inscribe Scroll'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="relative z-10 text-center py-6">
                        <p className="text-zinc-400 mb-4">You must be a known scholar to add to the archives.</p>
                        <Link to="/auth" className="inline-flex items-center px-6 py-2 rounded-xl bg-arabian-gold text-midnight font-bold hover:bg-yellow-400 hover:shadow-[0_0_15px_rgba(251,191,36,0.4)] transition-all">
                            Sign In to Inscribe
                        </Link>
                    </div>
                )}
            </div>

            {/* Comments List */}
            <div className="space-y-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 text-arabian-gold animate-spin" />
                    </div>
                ) : comments.length > 0 ? (
                    comments.map((comment) => (
                        <div key={comment.id} className="glass-panel border-white/5 rounded-2xl p-6 transition-all hover:bg-white/[0.03]">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center space-x-3">
                                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-arabian-gold/20 to-jinn-green/20 border border-white/10 flex items-center justify-center text-arabian-gold font-serif text-sm">
                                        {(comment.profiles?.display_name || comment.user_name || 'W').charAt(0).toUpperCase()}
                                    </div>
                                    <span className="font-medium text-zinc-200 text-sm">{comment.profiles?.display_name || comment.user_name || 'Anonymous'}</span>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <span className="text-xs text-zinc-500">
                                        {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                                    </span>
                                    {(userProfile?.role === 'admin' || session?.user?.id === comment.user_id) && (
                                        <button
                                            onClick={() => handleDeleteComment(comment.id)}
                                            className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                                            title="Delete Note"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <p className="text-zinc-300 text-sm leading-relaxed pl-11">
                                {comment.content}
                            </p>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-12 glass-panel rounded-2xl border-white/5 border-dashed">
                        <p className="text-zinc-500 text-sm">No notes have been inscribed yet. Be the first scholar.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CommentSection;
