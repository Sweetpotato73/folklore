import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Lock, Loader2, BookKey } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Auth = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        displayName: ''
    });

    // If user is already logged in, send them away
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                navigate('/');
            }
        });
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            if (isLogin) {
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email: formData.email,
                    password: formData.password
                });
                if (signInError) throw signInError;
                navigate('/');
            } else {
                // Sign Up Flow
                const { error: signUpError } = await supabase.auth.signUp({
                    email: formData.email,
                    password: formData.password,
                    options: {
                        data: {
                            display_name: formData.displayName // This triggers our profile SQL function
                        }
                    }
                });

                if (signUpError) throw signUpError;
                setMessage('Your scroll has been inscribed! Check your email to verify your account (if email confirmation is enabled in Supabase), or simply log in.');
                setIsLogin(true); // Switch to login view
            }
        } catch (err) {
            console.error(err);
            setError(err.message || 'An error occurred with the ancient magics.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen pt-24 pb-16 flex items-center justify-center px-4 relative">

            {/* Background flair */}
            <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-arabian-gold/10 rounded-full blur-[80px] pointer-events-none" />
            <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-jinn-green/10 rounded-full blur-[80px] pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md glass-panel p-8 rounded-3xl border-white/10 shadow-2xl relative z-10"
            >
                <div className="flex flex-col items-center mb-8">
                    <div className="w-14 h-14 bg-gradient-to-br from-arabian-gold/20 to-arabian-gold/5 rounded-full flex items-center justify-center border border-arabian-gold/20 mb-4 shadow-[0_0_15px_rgba(251,191,36,0.2)]">
                        {isLogin ? <Lock className="w-6 h-6 text-arabian-gold" /> : <BookKey className="w-6 h-6 text-arabian-gold" />}
                    </div>
                    <h2 className="text-3xl font-serif text-zinc-100 font-bold mb-2">
                        {isLogin ? "Scholar's Return" : "Join the Archives"}
                    </h2>
                    <p className="text-zinc-400 text-sm text-center">
                        {isLogin
                            ? "Provide your credentials to access the ancient texts."
                            : "Create an account to etch your notes into the legends and submit artworks."}
                    </p>
                </div>

                {error && (
                    <div className="mb-6 p-3 rounded-xl bg-red-950/40 border border-red-900/50 text-red-300 text-sm">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mb-6 p-3 rounded-xl bg-jinn-green/20 border border-jinn-green/30 text-green-300 text-sm">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {!isLogin && (
                        <div>
                            <input
                                type="text"
                                placeholder="Scholar Name (Display Name)"
                                required
                                value={formData.displayName}
                                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                                className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-arabian-gold transition-all"
                            />
                        </div>
                    )}
                    <div>
                        <input
                            type="email"
                            placeholder="Email Address"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-arabian-gold transition-all"
                        />
                    </div>
                    <div>
                        <input
                            type="password"
                            placeholder="Secret Phrase (Password)"
                            required
                            minLength={6}
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-arabian-gold transition-all"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex items-center justify-center px-4 py-3.5 rounded-xl bg-arabian-gold text-midnight hover:bg-yellow-400 hover:shadow-[0_0_15px_rgba(251,191,36,0.4)] transition-all font-bold mt-4 disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'Unlock Archives' : 'Inscribe My Name')}
                    </button>
                </form>

                <div className="mt-8 text-center text-sm">
                    <span className="text-zinc-500">
                        {isLogin ? "Don't have an account yet?" : "Already part of the archives?"}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError('');
                            setMessage('');
                        }}
                        className="ml-2 text-arabian-gold hover:text-yellow-300 transition-colors font-medium"
                    >
                        {isLogin ? "Sign Up here" : "Return to Login"}
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default Auth;
