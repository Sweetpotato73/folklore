import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Lock, LogOut, CheckCircle, XCircle, PlusCircle, Loader2, ShieldAlert, ScrollText, Edit3, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Admin = () => {
    const [session, setSession] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);
    const [userProfile, setUserProfile] = useState(null);
    const navigate = useNavigate();

    // Dashboard State
    const [legends, setLegends] = useState([]);
    const [pendingArtworks, setPendingArtworks] = useState([]);
    const [activeTab, setActiveTab] = useState('legends'); // 'legends' or 'artworks'

    // Legend Management State
    const [newLegend, setNewLegend] = useState({
        title: '', arabic_name: '', category: '', description: '', origin: '', imageFile: null, danger_level: 1
    });
    const [isAddingLegend, setIsAddingLegend] = useState(false);
    const [editingLegendId, setEditingLegendId] = useState(null);
    const [isLegendModalOpen, setIsLegendModalOpen] = useState(false);
    const [legendMessage, setLegendMessage] = useState({ type: '', text: '' });

    // Artwork Edit State
    const [editingArtwork, setEditingArtwork] = useState(null);
    const [isUpdatingArtwork, setIsUpdatingArtwork] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session) {
                fetchUserProfile(session.user);
            } else {
                setIsLoading(false);
                navigate('/auth');
            }
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            if (session) {
                fetchUserProfile(session.user);
            } else {
                navigate('/auth');
            }
        });

        return () => subscription.unsubscribe();
    }, [navigate]);

    const fetchUserProfile = async (user) => {
        try {
            const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
            if (data) {
                setIsAdmin(data.role === 'admin');
                setUserProfile(data);
            } else {
                setUserProfile({ display_name: user.user_metadata?.display_name, email: user.email });
                setIsAdmin(false);
            }
        } catch (err) {
            console.error('Error fetching profile', err);
            setIsAdmin(false);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (session) {
            fetchDashboardData();
        }
    }, [session, activeTab]);

    const fetchDashboardData = async () => {
        if (!isAdmin) return;

        // Always fetch legends as they might be needed for the artwork edit dropdown
        const { data: legendsData } = await supabase.from('legends').select('*').order('created_at', { ascending: false });
        if (legendsData) setLegends(legendsData);

        if (activeTab === 'artworks') {
            const { data } = await supabase
                .from('artworks')
                .select('*, legends(title)')
                .eq('is_approved', false)
                .order('created_at', { ascending: false });
            if (data) setPendingArtworks(data);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    const handleApproveArtwork = async (id, isApproved) => {
        if (!isApproved) {
            await supabase.from('artworks').delete().eq('id', id);
        } else {
            await supabase.from('artworks').update({ is_approved: true }).eq('id', id);
        }
        fetchDashboardData();
    };

    const handleInscribeArtwork = async (art) => {
        try {
            setIsLoading(true);
            // 1. Create a new legend entry from the artwork metadata
            const { data: newLegend, error: legendError } = await supabase
                .from('legends')
                .insert([{
                    title: art.title,
                    arabic_name: art.arabic_name || '',
                    category: art.category || 'Community Submission',
                    description: art.description || 'A legend contributed by our community.',
                    origin: art.origin || 'Community Archives',
                    image_url: art.image_url,
                    danger_level: art.danger_level || 1
                }])
                .select()
                .single();

            if (legendError) throw legendError;

            // 2. Link the artwork to the new legend and approve it
            const { error: artworkError } = await supabase
                .from('artworks')
                .update({
                    is_approved: true,
                    legend_id: newLegend.id
                })
                .eq('id', art.id);

            if (artworkError) throw artworkError;

            alert('Successfully inscribed into the Ancient Archives!');
            fetchDashboardData();
        } catch (err) {
            console.error('Inscription error:', err);
            alert('Failed to inscribe: ' + err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateArtwork = async (e) => {
        e.preventDefault();
        try {
            setIsUpdatingArtwork(true);
            const { error } = await supabase
                .from('artworks')
                .update({
                    title: editingArtwork.title,
                    legend_id: editingArtwork.legend_id || null,
                    arabic_name: editingArtwork.arabic_name || '',
                    category: editingArtwork.category || '',
                    origin: editingArtwork.origin || '',
                    description: editingArtwork.description || '',
                    danger_level: parseInt(editingArtwork.danger_level) || 1
                })
                .eq('id', editingArtwork.id);

            if (error) throw error;
            setEditingArtwork(null);
            fetchDashboardData();
        } catch (err) {
            console.error('Error updating artwork', err);
        } finally {
            setIsUpdatingArtwork(false);
        }
    };

    const handleDeleteLegend = async (id) => {
        if (window.confirm('Are you sure you want to banish this legend from the archives?')) {
            await supabase.from('legends').delete().eq('id', id);
            fetchDashboardData();
        }
    };

    const handleEditLegend = (legend) => {
        setEditingLegendId(legend.id);
        setNewLegend({
            title: legend.title,
            arabic_name: legend.arabic_name,
            category: legend.category,
            description: legend.description,
            origin: legend.origin,
            danger_level: legend.danger_level || 1,
            imageFile: null
        });
        setIsLegendModalOpen(true);
    };

    const handleCancelEdit = () => {
        setEditingLegendId(null);
        setNewLegend({ title: '', arabic_name: '', category: '', description: '', origin: '', imageFile: null, danger_level: 1 });
        setIsLegendModalOpen(false);
        setLegendMessage({ type: '', text: '' });
    };

    const handleSaveLegend = async (e) => {
        e.preventDefault();

        // Strict Validation
        if (!newLegend.title.trim() || !newLegend.arabic_name.trim() || !newLegend.category || !newLegend.description.trim() || !newLegend.origin.trim()) {
            setLegendMessage({ type: 'error', text: 'All scrolls must be fully inscribed! Please fill every field.' });
            return;
        }

        setIsAddingLegend(true);
        setLegendMessage({ type: '', text: '' });

        try {
            let imageUrl = '';

            // Handle image upload if a new file is selected
            if (newLegend.imageFile) {
                const fileExt = newLegend.imageFile.name.split('.').pop();
                const fileName = `${Math.random()}.${fileExt}`;
                const filePath = `legends/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('legends-images')
                    .upload(filePath, newLegend.imageFile);

                if (uploadError) throw uploadError;

                const { data: publicUrlData } = supabase.storage
                    .from('legends-images')
                    .getPublicUrl(filePath);

                imageUrl = publicUrlData.publicUrl;
            }

            const legendData = {
                title: newLegend.title,
                arabic_name: newLegend.arabic_name,
                category: newLegend.category,
                description: newLegend.description,
                origin: newLegend.origin,
                danger_level: parseInt(newLegend.danger_level)
            };

            if (imageUrl) {
                legendData.image_url = imageUrl;
            }

            if (editingLegendId) {
                const { error: updateError } = await supabase
                    .from('legends')
                    .update(legendData)
                    .eq('id', editingLegendId);

                if (updateError) throw updateError;
                alert('Legend successfully updated!');
            } else {
                const { error: insertError } = await supabase
                    .from('legends')
                    .insert([legendData]);

                if (insertError) throw insertError;
                alert('Legend successfully inscribed!');
            }

            handleCancelEdit();
            fetchDashboardData();
        } catch (err) {
            console.error(err);
            setLegendMessage({ type: 'error', text: err.message || 'Failed to preserve the legend.' });
        } finally {
            setIsAddingLegend(false);
        }
    };


    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-12 h-12 text-arabian-gold animate-spin" /></div>;
    }

    // --- ACCESS DENIED VIEW ---
    if (!isAdmin) {
        return (
            <div className="min-h-screen pt-24 pb-16 flex items-center justify-center px-4 relative">
                <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-red-900/10 rounded-full blur-[80px] pointer-events-none" />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full max-w-md glass-panel p-8 rounded-3xl border-red-900/30 shadow-2xl relative text-center"
                >
                    <div className="w-16 h-16 bg-red-950/50 rounded-full flex items-center justify-center border border-red-900 mx-auto mb-6">
                        <ShieldAlert className="w-8 h-8 text-red-500" />
                    </div>
                    <h2 className="text-3xl font-serif text-zinc-100 font-bold mb-4">Access Denied</h2>
                    <p className="text-zinc-400 mb-6">
                        You lack the proper clearance to enter the Inner Archives.
                        Only scribes with the <strong>Admin</strong> role can view this domain.
                    </p>

                    <div className="flex flex-col space-y-3">
                        <button
                            onClick={() => navigate('/')}
                            className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-colors border border-white/10"
                        >
                            Return to Public Archives
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    // --- DASHBOARD VIEW ---
    return (
        <div className="min-h-screen pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-4xl font-serif font-bold text-zinc-100 flex items-center">
                        Inner Archives
                    </h1>
                    <p className="text-zinc-400 mt-2">Welcome, {userProfile?.display_name || 'Scholar'}. Manage legends, artworks, and shape the folklore.</p>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex items-center px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors border border-white/5"
                >
                    <LogOut className="w-4 h-4 mr-2" /> Logout
                </button>
            </div>

            <div className="flex space-x-2 mb-8 border-b border-white/10 pb-px">
                <button
                    onClick={() => setActiveTab('legends')}
                    className={`px-6 py-3 font-medium text-sm transition-all duration-300 relative ${activeTab === 'legends' ? 'text-arabian-gold' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    Manage Legends
                    {activeTab === 'legends' && <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-arabian-gold shadow-[0_0_8px_rgba(251,191,36,0.6)]" />}
                </button>
                <button
                    onClick={() => setActiveTab('artworks')}
                    className={`px-6 py-3 font-medium text-sm transition-all duration-300 relative flex items-center ${activeTab === 'artworks' ? 'text-arabian-gold' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    Artwork Submissions
                    {pendingArtworks.length > 0 && <span className="ml-2 bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full text-xs">{pendingArtworks.length}</span>}
                    {activeTab === 'artworks' && <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-arabian-gold shadow-[0_0_8px_rgba(251,191,36,0.6)]" />}
                </button>
            </div>

            {/* LEGENDS TAB */}
            {activeTab === 'legends' && (
                <div>
                    <div className="flex justify-between items-center mb-8 text-zinc-100">
                        <h2 className="text-2xl font-serif">Current Archives ({legends.length})</h2>
                        <button
                            onClick={() => {
                                setEditingLegendId(null);
                                setNewLegend({ title: '', arabic_name: '', category: '', description: '', origin: '', imageFile: null, danger_level: 1 });
                                setIsLegendModalOpen(true);
                            }}
                            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-jinn-green text-midnight font-bold hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all hover:scale-[1.02]"
                        >
                            <PlusCircle className="w-5 h-5 mr-2" /> Inscribe New Legend
                        </button>
                    </div>

                    {legends.length === 0 ? (
                        <div className="p-12 text-center text-zinc-500 glass-panel rounded-2xl border-dashed">No legends inscribed yet.</div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {legends.map(legend => (
                                <div key={legend.id} className="glass-panel overflow-hidden rounded-2xl border-white/5 group hover:border-white/10 transition-all">
                                    <div className="flex">
                                        <div className="w-32 h-32 flex-shrink-0 relative overflow-hidden">
                                            <img src={legend.image_url || 'https://via.placeholder.com/300x400'} alt={legend.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                            <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-red-400 border border-red-900/50 backdrop-blur-sm">
                                                Lvl {legend.danger_level}
                                            </div>
                                        </div>
                                        <div className="p-4 flex-grow flex flex-col justify-between">
                                            <div>
                                                <div className="flex justify-between items-start">
                                                    <h4 className="text-zinc-100 font-serif font-bold text-lg leading-tight">{legend.title}</h4>
                                                    <div className="flex space-x-1">
                                                        <button onClick={() => handleEditLegend(legend)} className="p-2 text-zinc-500 hover:text-arabian-gold hover:bg-arabian-gold/10 rounded-lg transition-colors">
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>
                                                        <button onClick={() => handleDeleteLegend(legend.id)} className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                                <p className="text-arabian-gold font-arabic text-sm mb-1">{legend.arabic_name}</p>
                                                <p className="text-zinc-500 text-xs">{legend.category} • {legend.origin}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ARTWORKS TAB */}
            {activeTab === 'artworks' && (
                <div>
                    <h2 className="text-xl font-serif text-zinc-100 mb-6 flex items-center">
                        Pending Community Submissions
                    </h2>
                    {pendingArtworks.length === 0 ? (
                        <div className="p-12 text-center text-zinc-500 glass-panel rounded-2xl border-dashed">
                            No pending artworks to review.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {pendingArtworks.map(art => (
                                <div key={art.id} className="glass-panel overflow-hidden rounded-xl border-white/10 flex flex-col">
                                    <img src={art.image_url} alt={art.title} className="w-full h-48 object-cover" />
                                    <div className="p-4 flex-grow flex flex-col justify-between">
                                        <div>
                                            <h4 className="text-zinc-200 font-bold text-lg">{art.title}</h4>
                                            <p className="text-zinc-400 text-sm mb-2">By {art.artist_name}</p>
                                            {art.legends?.title && (
                                                <span className="text-xs text-arabian-gold bg-arabian-gold/10 px-2 py-0.5 rounded border border-arabian-gold/20 mb-4 inline-block">
                                                    Legend: {art.legends.title}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-col space-y-2 mt-4">
                                            <button onClick={() => setEditingArtwork(art)} className="w-full py-1.5 bg-white/5 text-zinc-300 hover:bg-white/10 rounded-lg text-xs font-medium border border-white/10">
                                                Edit Details
                                            </button>
                                            <button
                                                onClick={() => handleInscribeArtwork(art)}
                                                className="w-full py-1.5 bg-arabian-gold/10 text-arabian-gold hover:bg-arabian-gold/20 rounded-lg text-xs font-medium border border-arabian-gold/30 flex items-center justify-center gap-1.5"
                                            >
                                                <ScrollText className="w-3.5 h-3.5" /> Inscribe as Legend
                                            </button>
                                            <div className="flex space-x-3">
                                                <button onClick={() => handleApproveArtwork(art.id, true)} className="flex-1 flex items-center justify-center py-2 bg-jinn-green/20 text-green-400 hover:bg-jinn-green/30 rounded-lg transition-colors text-sm font-medium border border-jinn-green/30">
                                                    <CheckCircle className="w-4 h-4 mr-1.5" /> Approve
                                                </button>
                                                <button onClick={() => handleApproveArtwork(art.id, false)} className="flex-1 flex items-center justify-center py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors text-sm font-medium border border-red-500/20">
                                                    <XCircle className="w-4 h-4 mr-1.5" /> Reject
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Artwork Edit Modal */}
            {editingArtwork && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setEditingArtwork(null)} />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="relative w-full max-w-lg glass-panel bg-desert-night rounded-3xl p-8 border-white/10"
                    >
                        <h3 className="text-2xl font-serif text-zinc-100 mb-6 font-bold">Edit Artwork Details</h3>
                        <form onSubmit={handleUpdateArtwork} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-2">Title</label>
                                <input
                                    type="text"
                                    value={editingArtwork.title}
                                    onChange={e => setEditingArtwork({ ...editingArtwork, title: e.target.value })}
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-2">Link to Legend</label>
                                <select
                                    value={editingArtwork.legend_id || ''}
                                    onChange={e => setEditingArtwork({ ...editingArtwork, legend_id: e.target.value })}
                                    className="w-full px-4 py-3 bg-[#121626] border border-white/10 rounded-xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                >
                                    <option value="">No Legend Linked</option>
                                    {legends.map(l => (
                                        <option key={l.id} value={l.id}>{l.title}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2">Arabic Name</label>
                                    <input
                                        type="text"
                                        value={editingArtwork.arabic_name || ''}
                                        onChange={e => setEditingArtwork({ ...editingArtwork, arabic_name: e.target.value })}
                                        className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-zinc-100 font-arabic focus:ring-1 focus:ring-arabian-gold"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2">Category</label>
                                    <select
                                        value={editingArtwork.category || ''}
                                        onChange={e => setEditingArtwork({ ...editingArtwork, category: e.target.value })}
                                        className="w-full px-4 py-3 bg-[#121626] border border-white/10 rounded-xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                    >
                                        <option value="">Select Category</option>
                                        <option>Jinn</option>
                                        <option>Legendary Creature</option>
                                        <option>Mythical Bird</option>
                                        <option>Monster</option>
                                        <option>Folk Tale</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2">Origin</label>
                                    <input
                                        type="text"
                                        value={editingArtwork.origin || ''}
                                        onChange={e => setEditingArtwork({ ...editingArtwork, origin: e.target.value })}
                                        className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2">Danger Level (1-5)</label>
                                    <div className="flex items-center space-x-2 h-[50px]">
                                        {[1, 2, 3, 4, 5].map((level) => (
                                            <button
                                                key={level}
                                                type="button"
                                                onClick={() => setEditingArtwork({ ...editingArtwork, danger_level: level })}
                                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${editingArtwork.danger_level == level
                                                    ? 'bg-red-500 text-white shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                                                    : 'bg-white/5 text-zinc-500 hover:bg-white/10'
                                                    }`}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-2">Lore Description</label>
                                <textarea
                                    rows={4}
                                    value={editingArtwork.description || ''}
                                    onChange={e => setEditingArtwork({ ...editingArtwork, description: e.target.value })}
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold resize-none"
                                />
                            </div>
                            <div className="flex space-x-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setEditingArtwork(null)}
                                    className="flex-1 py-3 px-4 rounded-xl bg-white/5 text-zinc-400 hover:bg-white/10 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isUpdatingArtwork}
                                    className="flex-1 py-3 px-4 rounded-xl bg-arabian-gold text-midnight font-bold hover:bg-yellow-400 transition-colors"
                                >
                                    {isUpdatingArtwork ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}


            {/* LEGEND EDIT/CREATE MODAL */}
            {isLegendModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-midnight/95 backdrop-blur-xl overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="w-full max-w-4xl glass-panel p-6 sm:p-10 rounded-3xl border-white/10 shadow-2xl relative my-auto"
                    >
                        <button
                            onClick={handleCancelEdit}
                            className="absolute top-6 right-6 p-2 text-zinc-500 hover:text-white bg-white/5 rounded-full transition-colors"
                        >
                            <XCircle className="w-6 h-6" />
                        </button>

                        <div className="mb-10 text-center">
                            <span className="inline-block px-3 py-1 rounded-full bg-arabian-gold/10 text-arabian-gold text-[10px] font-bold uppercase tracking-wider border border-arabian-gold/20 mb-4">
                                {editingLegendId ? 'Archive Revision' : 'New Inscription'}
                            </span>
                            <h2 className="text-4xl font-serif text-white font-bold">{editingLegendId ? 'Refine the Legend' : 'Inscribe into Database'}</h2>
                            <p className="text-zinc-400 mt-2">Update the ancient records with accuracy and care.</p>

                            {legendMessage.text && (
                                <p className={`mt-6 text-sm p-4 rounded-xl ${legendMessage.type === 'error' ? 'bg-red-950/50 text-red-200 border border-red-900/30' : 'bg-jinn-green/20 text-green-200 border border-jinn-green/30'}`}>
                                    {legendMessage.text}
                                </p>
                            )}
                        </div>

                        <form onSubmit={handleSaveLegend} className="space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2">English Title</label>
                                        <input
                                            type="text"
                                            required
                                            value={newLegend.title}
                                            onChange={e => setNewLegend({ ...newLegend, title: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                            placeholder="The Weaver of Shadows"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2">Arabic Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={newLegend.arabic_name}
                                            onChange={e => setNewLegend({ ...newLegend, arabic_name: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-zinc-100 font-arabic focus:ring-1 focus:ring-arabian-gold"
                                            placeholder="ناسج الظلال"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2">Origin</label>
                                        <input
                                            type="text"
                                            required
                                            value={newLegend.origin}
                                            onChange={e => setNewLegend({ ...newLegend, origin: e.target.value })}
                                            className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                            placeholder="Mesopotamian Myths"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2">Category</label>
                                        <select
                                            value={newLegend.category}
                                            onChange={e => setNewLegend({ ...newLegend, category: e.target.value })}
                                            required
                                            className="w-full px-5 py-3.5 bg-[#121626] border border-white/10 rounded-2xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold"
                                        >
                                            <option value="" disabled>Select Realm</option>
                                            <option>Jinn</option>
                                            <option>Legendary Creature</option>
                                            <option>Mythical Bird</option>
                                            <option>Monster</option>
                                            <option>Folk Tale</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2">Danger Level (1-5)</label>
                                        <div className="flex items-center space-x-3 bg-black/20 p-2 rounded-2xl border border-white/5">
                                            {[1, 2, 3, 4, 5].map((level) => (
                                                <button
                                                    key={level}
                                                    type="button"
                                                    onClick={() => setNewLegend({ ...newLegend, danger_level: level })}
                                                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${newLegend.danger_level === level
                                                        ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                                                        : 'bg-white/5 text-zinc-500 hover:bg-white/10 text-white/40'
                                                        }`}
                                                >
                                                    {level}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2">Cover Image</label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={e => setNewLegend({ ...newLegend, imageFile: e.target.files[0] })}
                                            className="w-full text-xs text-zinc-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:bg-arabian-gold/10 file:text-arabian-gold file:font-bold hover:file:bg-arabian-gold/20 transition-all cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-2">The Archive Description</label>
                                <textarea
                                    required
                                    rows={5}
                                    value={newLegend.description}
                                    onChange={e => setNewLegend({ ...newLegend, description: e.target.value })}
                                    className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-zinc-100 focus:ring-1 focus:ring-arabian-gold resize-none"
                                    placeholder="Tell the tale as it was passed down through the ages..."
                                />
                            </div>

                            <div className="flex space-x-6 pt-6">
                                <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    className="flex-1 py-4 px-6 rounded-2xl bg-white/5 text-zinc-400 hover:bg-white/10 transition-colors border border-white/10 font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isAddingLegend}
                                    className="flex-[2] py-4 px-6 rounded-2xl bg-arabian-gold text-midnight font-bold hover:bg-yellow-400 transition-all shadow-[0_0_30px_rgba(251,191,36,0.2)] hover:shadow-[0_0_40px_rgba(251,191,36,0.4)] flex justify-center items-center gap-3"
                                >
                                    {isAddingLegend ? <Loader2 className="w-5 h-5 animate-spin" /> : (editingLegendId ? 'Update Archive' : 'Inscribe into Database')}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default Admin;
