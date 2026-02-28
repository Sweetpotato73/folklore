import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion'; // eslint-disable-line no-unused-vars
import { Search, Flame, Sparkles, BookOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';

const categories = ['All', 'Jinn', 'Legendary Creature', 'Mythical Bird', 'Monster', 'Folk Tale'];

const Home = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [legends, setLegends] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchLegends();
  }, []);

  const fetchLegends = async () => {
    try {
      const { data, error } = await supabase
        .from('legends')
        .select('*');

      if (error) throw error;
      setLegends(data || []);
    } catch (err) {
      // Error is caught by the UI or handled by Supabase
    } finally {
      setIsLoading(false);
    }
  };

  const filteredLegends = legends.filter(legend => {
    const matchesSearch = legend.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (legend.arabic_name && legend.arabic_name.includes(searchTerm));
    const matchesCategory = activeCategory === 'All' || legend.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="pt-16 min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 md:pt-32 md:pb-24">
        {/* Mystical Background effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-jinn-green/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-arabian-gold/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-5xl md:text-7xl font-bold mb-6 text-zinc-100"
          >
            Discover the <span className="text-transparent bg-clip-text bg-gradient-to-r from-arabian-gold to-jinn-green">Myths</span> of the Sands
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-4 text-xl text-zinc-400 max-w-2xl mx-auto"
          >
            An interactive archive preserving the rich tapestry of Arabic folklore, legendary creatures, jinn, and ancient tales.
          </motion.p>

          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-10 max-w-2xl mx-auto relative group"
          >
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-zinc-500 group-focus-within:text-arabian-gold transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Search legends by English or Arabic name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-arabian-gold/50 focus:border-transparent glass-panel backdrop-blur-xl transition-all"
            />
          </motion.div>
        </div>
      </section>

      {/* Categories Filter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap gap-3 justify-center mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeCategory === cat
                ? 'bg-arabian-gold text-midnight shadow-[0_0_15px_rgba(251,191,36,0.5)]'
                : 'bg-white/5 text-zinc-400 hover:bg-white/10 border border-white/5'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Masonry-style Grid */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Flame className="w-12 h-12 text-arabian-gold animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pb-20">
            {filteredLegends.map((legend, index) => (
              <Link key={legend.id} to={`/legend/${legend.id}`} className="block h-full">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="relative group h-full flex flex-col rounded-2xl overflow-hidden glass-panel border-white/10 hover:border-arabian-gold/50 transition-all duration-500 cursor-pointer shadow-xl hover:shadow-arabian-gold/10"
                >
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-t from-desert-night via-transparent to-transparent z-10 transition-opacity duration-300 group-hover:opacity-80" />
                    <img
                      src={legend.image_url || 'https://via.placeholder.com/400x500'}
                      alt={legend.title}
                      className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                    />

                    {/* Category Badge */}
                    <div className="absolute top-4 left-4 z-20">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/60 backdrop-blur-md text-arabian-gold border border-arabian-gold/30">
                        {legend.category === 'Jinn' ? <Flame className="w-3 h-3 mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
                        {legend.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-grow flex flex-col relative z-20 bg-desert-night/40 backdrop-blur-sm group-hover:bg-desert-night/80 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-2xl font-serif font-bold text-zinc-100 group-hover:text-arabian-gold transition-colors leading-tight">
                          {legend.title}
                        </h3>
                        <p className="text-arabian-gold font-arabic text-lg mt-1 opacity-90">
                          {legend.arabic_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center text-[10px] text-zinc-500 mb-4 font-bold uppercase tracking-widest">
                      <div className="flex items-center mr-4 bg-white/5 px-2 py-1 rounded">
                        <BookOpen className="w-3 h-3 mr-1.5" />
                        {legend.origin}
                      </div>
                      <div className="flex items-center text-red-400 bg-red-400/10 px-2 py-1 rounded border border-red-900/30">
                        <Flame className="w-3 h-3 mr-1" />
                        Lvl {legend.danger_level || 1}
                      </div>
                    </div>

                    <p className="text-zinc-400 text-sm line-clamp-3 leading-relaxed mb-6">
                      {legend.description}
                    </p>

                    <div className="mt-auto flex justify-between items-center opacity-0 transform translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                      <span className="text-sm font-bold text-arabian-gold uppercase tracking-tighter">Enter the Tale</span>
                      <div className="h-px bg-gradient-to-r from-arabian-gold/50 to-transparent flex-grow ml-4"></div>
                    </div>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        )}

        {filteredLegends.length === 0 && (
          <div className="text-center py-20 text-zinc-500">
            <Flame className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg">No legends found in the ancient dusty tomes.</p>
            {!isLoading && legends.length === 0 && (
              <p className="text-sm mt-2 text-zinc-600 italic">
                The archives appear empty. Please ensure the database is initialized with `MASTER_SETUP.sql`.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;