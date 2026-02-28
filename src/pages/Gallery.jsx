import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { ImagePlus, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

// Placeholder until DB has data
const placeholderArtworks = [
    { id: 'p1', title: 'The True Qareen', artist_name: 'Zayd Ali', image_url: 'https://images.unsplash.com/photo-1542466504-20b17b2f694e?auto=format&fit=crop&q=80', is_featured: true, is_approved: true },
    { id: 'p2', title: 'Flight of the Roc', artist_name: 'Fatima N.', image_url: 'https://images.unsplash.com/photo-1508215885820-4585e5610996?auto=format&fit=crop&q=80', is_featured: false, is_approved: true },
    { id: 'p3', title: 'Desert Ghoul', artist_name: 'Khalid', image_url: 'https://images.unsplash.com/photo-1522069213448-443a614da8b6?auto=format&fit=crop&q=80', is_featured: false, is_approved: true }
];

const Gallery = () => {
    const [artworks, setArtworks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
    const [session, setSession] = useState(null);
    const [userProfile, setUserProfile] = useState(null);

    // Form State
    const [legends, setLegends] = useState([]);
    const [submitForm, setSubmitForm] = useState({ title: '', legendId: '', imageFile: null });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitMessage, setSubmitMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        fetchLegends();

        const initializeAuth = async () => {
            const { data: { session: initialSession } } = await supabase.auth.getSession();
            setSession(initialSession);
            if (initialSession) {
                fetchUserProfile(initialSession.user.id);
            }
        };

        initializeAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
            setSession(newSession);
            if (newSession) {
                fetchUserProfile(newSession.user.id);
            } else {
                setUserProfile(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    // Re-fetch artworks whenever auth state OR profile changes
    useEffect(() => {
        fetchArtworks();
    }, [session, userProfile]);

    const fetchLegends = async () => {
        const { data } = await supabase.from('legends').select('id, title').order('title');
        if (data) setLegends(data);
    };

    const fetchUserProfile = async (userId) => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('display_name')
                .eq('id', userId)
                .single();
            if (data) setUserProfile(data);
        } catch (err) {
            console.error('Error fetching profile:', err);
        }
    };

    const fetchArtworks = async () => {
        try {
            setIsLoading(true);

            let query = supabase
                .from('artworks')
                .select('*, legends(title)')
                .order('created_at', { ascending: false });

            // Apply Security Filters (Defense in Depth)
            const userId = session?.user?.id;
            const isAdmin = userProfile?.role === 'admin';

            if (!isAdmin) {
                if (userId) {
                    // Logged in: Approved OR my own
                    query = query.or(`is_approved.eq.true,user_id.eq.${userId}`);
                } else {
                    // Guest: ONLY approved
                    query = query.eq('is_approved', true);
                }
            }

            const { data, error } = await query;
            if (error) throw error;
            setArtworks(data && data.length > 0 ? data : placeholderArtworks);
        } catch (err) {
            console.error('Error fetching artwork:', err);
            setArtworks(placeholderArtworks);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSubmitForm({ ...submitForm, imageFile: e.target.files[0] });
        }
    };

    const handleSubmitArtwork = async (e) => {
        e.preventDefault();

        if (!session) {
            setSubmitMessage({ type: 'error', text: 'You must be logged in to offer your art to the archives.' });
            return;
        }

        if (!submitForm.imageFile || !submitForm.title) {
            setSubmitMessage({ type: 'error', text: 'Please complete the ancient scroll (fill all fields).' });
            return;
        }

        try {
            setIsSubmitting(true);
            setSubmitMessage({ type: '', text: '' });

            // 1. Upload Image to Storage
            const fileExt = submitForm.imageFile.name.split('.').pop();
            const fileName = `${Math.random()}.${fileExt}`;
            const filePath = `user-submissions/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('artworks-images')
                .upload(filePath, submitForm.imageFile);

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: publicUrlData } = supabase.storage
                .from('artworks-images')
                .getPublicUrl(filePath);

            // 3. Insert into Table (pending approval)
            const { error: insertError } = await supabase
                .from('artworks')
                .insert([
                    {
                        title: submitForm.title,
                        artist_name: userProfile?.display_name || 'Anonymous Scholar',
                        image_url: publicUrlData.publicUrl,
                        legend_id: submitForm.legendId || null,
                        is_approved: false, // Requires admin approval
                        user_id: session.user.id
                    }
                ]);

            if (insertError) throw insertError;

            setSubmitMessage({ type: 'success', text: 'Your artwork has been submitted to the scholars for review!' });
            setTimeout(() => {
                setIsSubmitModalOpen(false);
                setSubmitForm({ title: '', legendId: '', imageFile: null });
                setSubmitMessage({ type: '', text: '' });
            }, 3000);

        } catch (err) {
            console.error('Submission error:', err);
            setSubmitMessage({
                type: 'error',
                text: err.message || 'Something went wrong while inscribing your art. Please check your storage settings.'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen pt-24 pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                    <div>
                        <motion.h1
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="text-4xl md:text-5xl font-bold font-serif text-zinc-100 mb-4 flex items-center"
                        >
                            <Sparkles className="w-8 h-8 mr-3 text-arabian-gold" />
                            Artist's Gallery
                        </motion.h1>
                        <motion.p
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            className="text-zinc-400 max-w-2xl text-lg"
                        >
                            A visual grimoire of community-submitted artwork inspired by the deep lore of Arabic legends and jinn.
                        </motion.p>
                    </div>

                    <motion.button
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={() => {
                            if (!session) {
                                // Provide a warning inside the modal by opening it and rejecting
                                setIsSubmitModalOpen(true);
                                setSubmitMessage({ type: 'error', text: 'Please log in to offer your art to the archives.' });
                            } else {
                                setIsSubmitModalOpen(true);
                                setSubmitMessage({ type: '', text: '' });
                            }
                        }}
                        className="flex items-center px-6 py-3 rounded-xl bg-arabian-gold text-midnight font-bold hover:bg-yellow-400 hover:shadow-[0_0_20px_rgba(251,191,36,0.5)] transition-all duration-300"
                    >
                        <ImagePlus className="w-5 h-5 mr-2" />
                        Submit Artwork
                    </motion.button>
                </div>

                {/* Gallery Grid */}
                {isLoading ? (
                    <div className="flex justify-center py-32">
                        <Loader2 className="w-12 h-12 text-arabian-gold animate-spin" />
                    </div>
                ) : (
                    <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
                        {artworks.map((art, index) => (
                            <motion.div
                                key={art.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                className="break-inside-avoid relative group rounded-2xl overflow-hidden glass-panel border-white/10"
                            >
                                <img
                                    src={art.image_url}
                                    alt={art.title}
                                    className="w-full object-cover"
                                />

                                <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                                    <h3 className="text-xl font-bold text-zinc-100 mb-1">{art.title}</h3>
                                    <div className="flex items-center justify-between">
                                        <p className="text-arabian-gold text-sm font-medium">by {art.artist_name}</p>
                                        {(art.legends?.title || art.category) && (
                                            <span className="text-[10px] uppercase tracking-tighter text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                                                {art.legends?.title || art.category}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {art.is_featured && (
                                    <div className="absolute top-4 right-4 bg-arabian-gold text-midnight px-3 py-1 rounded-full text-xs font-bold shadow-lg z-20">
                                        Featured
                                    </div>
                                )}

                                {!art.is_approved && (
                                    <div className="absolute top-4 right-4 bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg z-20 flex items-center">
                                        <AlertCircle className="w-3 h-3 mr-1" />
                                        Pending Review
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* Submit Modal */}
                {isSubmitModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !isSubmitting && setIsSubmitModalOpen(false)} />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="relative w-full max-w-lg glass-panel bg-desert-night/95 rounded-3xl p-8 shadow-2xl border-white/10"
                        >
                            <h2 className="text-3xl font-serif text-zinc-100 mb-2">Offer Your Art</h2>
                            <p className="text-zinc-400 text-sm mb-6 pb-6 border-b border-white/10">
                                Share your depictions of the legends. Submissions are reviewed by scholars before being added to the public gallery.
                            </p>

                            {submitMessage.text && (
                                <div className={`p-4 rounded-xl mb-6 flex items-start text-sm ${submitMessage.type === 'error' ? 'bg-red-950/50 text-red-200 border border-red-900/50' : 'bg-jinn-green/20 text-green-200 border border-jinn-green/50'
                                    }`}>
                                    <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
                                    {submitMessage.text}
                                </div>
                            )}

                            <form onSubmit={handleSubmitArtwork} className="space-y-5">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Artwork Title</label>
                                    <input
                                        type="text"
                                        required
                                        value={submitForm.title}
                                        onChange={(e) => setSubmitForm({ ...submitForm, title: e.target.value })}
                                        className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-arabian-gold/50 focus:border-arabian-gold/50"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Inspired by Legend</label>
                                    <select
                                        value={submitForm.legendId}
                                        onChange={(e) => setSubmitForm({ ...submitForm, legendId: e.target.value })}
                                        className="w-full px-4 py-3 bg-[#121626] border border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:ring-1 focus:ring-arabian-gold/50 focus:border-arabian-gold/50"
                                    >
                                        <option value="">Select a Legend (Optional)</option>
                                        {legends.map(l => (
                                            <option key={l.id} value={l.id}>{l.title}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Artist Name</label>
                                    <input
                                        type="text"
                                        disabled
                                        value={userProfile?.display_name || 'Loading...'}
                                        className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-xl text-zinc-400 cursor-not-allowed italic"
                                    />
                                    <p className="text-xs text-zinc-500 mt-2">Drawn directly from your scholar profile.</p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Upload Image</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        required
                                        onChange={handleFileChange}
                                        className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:ring-1 focus:ring-arabian-gold/50 focus:border-arabian-gold/50 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-arabian-gold/10 file:text-arabian-gold hover:file:bg-arabian-gold/20"
                                    />
                                </div>

                                <div className="pt-4 flex justify-end space-x-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsSubmitModalOpen(false)}
                                        className="px-6 py-2.5 rounded-xl text-zinc-400 hover:text-white transition-colors font-medium"
                                        disabled={isSubmitting}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="flex items-center px-6 py-2.5 rounded-xl bg-arabian-gold text-midnight hover:bg-yellow-400 transition-colors font-bold disabled:opacity-50"
                                    >
                                        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default Gallery;
