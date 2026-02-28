import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, MapPin, Calendar, Share2, Flame, Sparkles, Loader2 } from 'lucide-react';
import CommentSection from '../components/comments/CommentSection';
import { supabase } from '../lib/supabase';

const LegendDetail = () => {
    const { id } = useParams();
    const [legend, setLegend] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchLegend();
    }, [id]);

    const fetchLegend = async () => {
        try {
            const { data, error } = await supabase.from('legends').select('*').eq('id', id).single();
            if (error) throw error;
            setLegend(data);
        } catch (err) {
            console.error('Error fetching legend:', err);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-12 h-12 text-arabian-gold animate-spin" /></div>;
    }

    if (!legend) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-4">
                <h2 className="text-3xl font-serif text-zinc-100 mb-4">Legend Lost to Time</h2>
                <p className="text-zinc-400 mb-8">The archive has no record of this specific tale.</p>
                <Link to="/" className="text-arabian-gold hover:underline">Return to Archives</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-24 pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                <Link to="/" className="inline-flex items-center text-zinc-400 hover:text-arabian-gold transition-colors mb-8 group">
                    <ArrowLeft className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
                    Back to Archive
                </Link>

                {/* Hero Section of Legend */}
                <div className="relative rounded-3xl overflow-hidden glass-panel border-white/10 shadow-2xl">
                    {/* Content Header (Title, Category, Origin) */}
                    <div className="p-8 md:p-12 border-b border-white/10">
                        <div className="flex items-center space-x-4 mb-6">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-white/5 border border-white/10 text-arabian-gold shadow-[0_0_10px_rgba(251,191,36,0.2)]">
                                {legend.category === 'Jinn' ? <Flame className="w-4 h-4 mr-1.5" /> : <Sparkles className="w-4 h-4 mr-1.5" />}
                                {legend.category}
                            </span>
                            <span className="text-zinc-500 flex items-center text-sm">
                                <Calendar className="w-4 h-4 mr-1" />
                                {new Date(legend.created_at).toLocaleDateString()}
                            </span>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <div>
                                <motion.h1
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="text-5xl lg:text-7xl font-bold font-serif text-zinc-100 drop-shadow-lg mb-2"
                                >
                                    {legend.title}
                                </motion.h1>

                                <motion.h2
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 }}
                                    className="text-3xl font-arabic text-arabian-gold/80"
                                >
                                    {legend.arabic_name}
                                </motion.h2>
                            </div>

                            <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-8 text-zinc-300 md:pb-2">
                                <div className="flex items-center">
                                    <MapPin className="w-5 h-5 mr-2 text-jinn-green" />
                                    <span className="text-lg tracking-wide uppercase font-medium">{legend.origin}</span>
                                </div>
                                <div className="flex items-center bg-red-950/30 border border-red-500/20 px-4 py-1 rounded-full">
                                    <Flame className="w-5 h-5 mr-2 text-red-500" />
                                    <span className="text-sm font-bold text-red-400">DANGER LEVEL: {legend.danger_level || 1}/5</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Two-Column Layout for Image and Description */}
                    <div className="flex flex-col lg:flex-row">

                        {/* Left Column: Image (Sticky on Desktop) */}
                        <div className="lg:w-1/2 p-8 md:p-12 lg:pr-6">
                            <div className="sticky top-32 rounded-2xl overflow-hidden glass-panel border-white/10 shadow-lg">
                                <div className="relative aspect-[4/5] w-full">
                                    <div className="absolute inset-0 bg-gradient-to-t from-desert-night/80 via-transparent to-transparent z-10" />
                                    <img
                                        src={legend.image_url || 'https://via.placeholder.com/800x1000'}
                                        alt={legend.title}
                                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Content and Comments */}
                        <div className="lg:w-1/2 p-8 md:p-12 lg:pl-6 flex flex-col">
                            <div className="prose prose-invert prose-lg max-w-none text-zinc-300 mb-12 leading-relaxed font-serif">
                                <p className="first-letter:text-7xl first-letter:font-bold first-letter:text-arabian-gold first-letter:mr-3 first-letter:float-left first-letter:font-serif">
                                    {legend.description}
                                </p>
                            </div>

                            <div className="pt-6 border-t border-white/10 flex items-center justify-between mb-16">
                                <div className="flex items-center space-x-4">
                                    <button className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors tooltip tooltip-right" data-tip="Share Legend">
                                        <Share2 className="w-5 h-5" />
                                    </button>
                                    <button className="flex items-center px-4 py-2 rounded-xl bg-jinn-green/10 text-jinn-green border border-jinn-green/20 hover:bg-jinn-green/20 transition-colors">
                                        <BookOpen className="w-4 h-4 mr-2" />
                                        Explore Similar
                                    </button>
                                </div>
                            </div>

                            {/* Comment Section Integrated here instead of below */}
                            <div className="mt-auto">
                                <div className="glass-panel p-6 rounded-2xl border-white/5">
                                    <CommentSection legendId={id} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default LegendDetail;
