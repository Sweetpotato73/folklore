import { Moon } from 'lucide-react';

const Footer = () => {
    return (
        <footer className="border-t border-white/5 bg-desert-night/80 backdrop-blur-sm mt-auto">
            <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col items-center justify-center space-y-4">
                    <div className="flex items-center gap-2">
                        <Moon className="h-5 w-5 text-arabian-gold" />
                        <span className="font-serif text-lg font-bold text-zinc-300 tracking-wider">
                            Arabic Folklore Archive
                        </span>
                    </div>
                    <p className="text-zinc-500 text-sm text-center max-w-md">
                        Dedicated to the preservation and exploration of myths, legendary creatures, jinn stories, and traditional tales from the Arab world.
                    </p>
                    <div className="text-zinc-600 text-xs">
                        &copy; {new Date().getFullYear()} Arabic Folklore Archive. All rights reserved.
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
