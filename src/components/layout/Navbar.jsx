import { Link, useNavigate } from 'react-router-dom';
import { Moon, Menu, X, LogIn, LogOut } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [session, setSession] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [userProfile, setUserProfile] = useState(null);
    const navigate = useNavigate();

    const fetchUserProfile = async (user) => {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (data) {
            setIsAdmin(data.role === 'admin');
            setUserProfile(data);
        } else {
            // Fallback for metadata if profile not yet created or found
            setUserProfile({
                display_name: user.user_metadata?.display_name,
                email: user.email
            });
        }
    };

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session) fetchUserProfile(session.user);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            if (session) {
                fetchUserProfile(session.user);
            } else {
                setIsAdmin(false);
                setUserProfile(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/');
    };

    return (
        <nav className="fixed w-full z-50 glass-panel border-b-0 border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <Link to="/" className="flex items-center gap-2 group">
                            <Moon className="h-6 w-6 text-arabian-gold group-hover:text-jinn-green transition-colors duration-300" />
                            <span className="font-serif text-xl font-bold tracking-wider text-zinc-100">
                                Folklore<span className="text-arabian-gold">Archive</span>
                            </span>
                        </Link>
                    </div>

                    {/* Desktop Menu */}
                    <div className="hidden md:block">
                        <div className="ml-10 flex items-center space-x-6">
                            <Link to="/" className="text-zinc-300 hover:text-arabian-gold px-3 py-2 rounded-md text-sm font-medium transition-colors">Archive</Link>
                            <Link to="/gallery" className="text-zinc-300 hover:text-arabian-gold px-3 py-2 rounded-md text-sm font-medium transition-colors">Gallery</Link>

                            {isAdmin && (
                                <Link to="/admin" className="text-arabian-gold hover:text-yellow-300 px-3 py-2 rounded-md text-sm font-medium transition-colors border border-arabian-gold/30 bg-arabian-gold/5">
                                    Admin
                                </Link>
                            )}

                            <div className="h-4 w-px bg-white/10 mx-2"></div>

                            {session ? (
                                <div className="flex items-center gap-4">
                                    <span className="text-zinc-400 text-sm font-medium border-l border-white/10 pl-4 py-1">
                                        {userProfile?.display_name || session.user.email}
                                    </span>
                                    <button onClick={handleLogout} className="flex items-center text-zinc-300 hover:text-red-400 px-3 py-2 text-sm font-medium transition-colors">
                                        <LogOut className="w-4 h-4 mr-1.5" /> Leave
                                    </button>
                                </div>
                            ) : (
                                <Link to="/auth" className="flex items-center text-arabian-gold hover:text-yellow-300 px-3 py-2 text-sm font-medium transition-colors">
                                    <LogIn className="w-4 h-4 mr-1.5" /> Sign In
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden flex items-center">
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="inline-flex items-center justify-center p-2 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-arabian-gold"
                        >
                            <span className="sr-only">Open main menu</span>
                            {isOpen ? <X className="block h-6 w-6" /> : <Menu className="block h-6 w-6" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            {isOpen && (
                <div className="md:hidden glass-panel border-t border-white/5">
                    <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                        <Link to="/" className="text-zinc-300 hover:text-arabian-gold block px-3 py-2 rounded-md text-base font-medium" onClick={() => setIsOpen(false)}>Archive</Link>
                        <Link to="/gallery" className="text-zinc-300 hover:text-arabian-gold block px-3 py-2 rounded-md text-base font-medium" onClick={() => setIsOpen(false)}>Gallery</Link>

                        {isAdmin && (
                            <Link to="/admin" className="text-arabian-gold hover:text-yellow-300 block px-3 py-2 rounded-md text-base font-medium transition-colors" onClick={() => setIsOpen(false)}>
                                Admin
                            </Link>
                        )}

                        <div className="my-2 border-t border-white/5"></div>

                        {session ? (
                            <>
                                <div className="px-3 py-2 text-arabian-gold text-sm font-medium border-b border-white/5 mb-2">
                                    Scholar: {userProfile?.display_name || session.user.email}
                                </div>
                                <button onClick={() => { handleLogout(); setIsOpen(false); }} className="w-full flex items-center text-zinc-300 hover:text-red-400 px-3 py-2 rounded-md text-base font-medium transition-colors">
                                    <LogOut className="w-5 h-5 mr-2" /> Leave
                                </button>
                            </>
                        ) : (
                            <Link to="/auth" className="flex items-center text-arabian-gold hover:text-yellow-300 px-3 py-2 rounded-md text-base font-medium transition-colors" onClick={() => setIsOpen(false)}>
                                <LogIn className="w-5 h-5 mr-2" /> Sign In
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
