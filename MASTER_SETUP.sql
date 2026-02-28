-- ==========================================
-- MASTER DATABASE SETUP & MOCK DATA
-- Run this ONCE in the Supabase SQL Editor
-- ==========================================

-- 1. CLEANUP (Ensures a fresh start with correct schema)
DROP TABLE IF EXISTS public.artworks;
DROP TABLE IF EXISTS public.comments;
DROP TABLE IF EXISTS public.legends;
DROP TABLE IF EXISTS public.profiles;

-- 2. CREATE TABLES
CREATE TABLE IF NOT EXISTS public.legends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    title TEXT NOT NULL,
    arabic_name TEXT,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    origin TEXT,
    image_url TEXT,
    danger_level INTEGER DEFAULT 1 CHECK (danger_level >= 1 AND danger_level <= 5)
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY, -- Will link to auth.users.id
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    display_name TEXT UNIQUE,
    role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin'))
);

CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    legend_id UUID REFERENCES public.legends(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_name TEXT DEFAULT 'Anonymous',
    content TEXT NOT NULL,
    parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
    is_moderated BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.artworks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    title TEXT NOT NULL,
    artist_name TEXT NOT NULL,
    image_url TEXT NOT NULL,
    legend_id UUID REFERENCES public.legends(id) ON DELETE SET NULL,
    user_id UUID,
    arabic_name TEXT,
    category TEXT,
    description TEXT,
    origin TEXT,
    danger_level INTEGER DEFAULT 1,
    is_featured BOOLEAN DEFAULT false,
    is_approved BOOLEAN DEFAULT false
);

-- 3. ENABLE RLS
ALTER TABLE public.legends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artworks ENABLE ROW LEVEL SECURITY;

-- 4. PROFILE AUTOMATION (FIXES COMMENT SUBMISSION)
-- Create a trigger to automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (
    new.id, 
    COALESCE(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)), 
    'user'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger the function every time a user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- BACKFILL: Create profiles for existing users who don't have one yet
-- This ensures that current logged-in users get a profile entry immediately
INSERT INTO public.profiles (id, display_name, role)
SELECT 
    id, 
    COALESCE(raw_user_meta_data->>'display_name', split_part(email, '@', 1)), 
    'user'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 5. POLICIES
-- Legends
DROP POLICY IF EXISTS "Public view legends" ON public.legends;
CREATE POLICY "Public view legends" ON public.legends FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage legends" ON public.legends;
CREATE POLICY "Admins manage legends" ON public.legends 
    FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Profiles
DROP POLICY IF EXISTS "Public view profiles" ON public.profiles;
CREATE POLICY "Public view profiles" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users manage own profile" ON public.profiles;
CREATE POLICY "Users manage own profile" ON public.profiles 
    FOR ALL USING (auth.uid() = id);

-- Comments
DROP POLICY IF EXISTS "Public view comments" ON public.comments;
CREATE POLICY "Public view comments" ON public.comments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Auth users insert comments" ON public.comments;
CREATE POLICY "Auth users insert comments" ON public.comments 
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users and Admins manage comments" ON public.comments;
CREATE POLICY "Users and Admins manage comments" ON public.comments 
    FOR ALL USING (
        auth.uid() = user_id OR 
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- Artworks
DROP POLICY IF EXISTS "Public view artworks" ON public.artworks;
CREATE POLICY "Public view artworks" ON public.artworks FOR SELECT USING (
    is_approved = true OR 
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

DROP POLICY IF EXISTS "Anyone insert artworks" ON public.artworks;
CREATE POLICY "Users can insert own artworks" ON public.artworks 
    FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND (auth.uid() = user_id OR user_id IS NULL));
-- Notice: If user_id is null, it should ideally be set by a trigger or handled by the app.
-- In our app, we always pass session.user.id.

DROP POLICY IF EXISTS "Admins manage artworks" ON public.artworks;
CREATE POLICY "Admins manage artworks" ON public.artworks 
    FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 5. MOCK DATA
-- Delete existing to avoid duplicates if re-running
DELETE FROM public.legends;

INSERT INTO public.legends (title, arabic_name, category, description, origin, image_url, danger_level)
VALUES 
('Ifrit', 'عفريت', 'Jinn', 'Powerful and cunning jinn born of fire. They are known for their enormous size and the ability to control smoke and flames.', 'Pre-Islamic Folklore', 'https://images.unsplash.com/photo-1542466504-20b17b2f694e?auto=format&fit=crop&q=80', 5),
('Ghouls', 'غول', 'Monster', 'Undead creatures that haunt graveyards to feast on human flesh. They can shapeshift to lure victims.', 'Bedouin Folklore', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=80', 4),
('The Roc', 'الرخ', 'Mythical Bird', 'A massive bird of prey that can carry elephants. Its wings darken the sun.', 'One Thousand and One Nights', 'https://images.unsplash.com/photo-1508215885820-4585e5610996?auto=format&fit=crop&q=80', 4),
('Bahamut', 'بهموت', 'Legendary Creature', 'A gargantuan fish that supports the entire earth upon its back.', 'Medieval Arabic Cosmography', 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&q=80', 5),
('Marid', 'مارد', 'Jinn', 'The most powerful and arrogant type of jinn, associated with the sea.', 'Arabian Mythology', 'https://images.unsplash.com/photo-1498623116890-37e912163d5d?auto=format&fit=crop&q=80', 4),
('Nasnas', 'نسناس', 'Monster', 'A creature appearing as half a human, having only one arm and one leg.', 'The Book of Idols', 'https://images.unsplash.com/photo-1522069213448-443a614da8b6?auto=format&fit=crop&q=80', 3),
('Zarqa al-Yamama', 'زرقاء اليمامة', 'Folk Tale', 'A woman with legendary vision who could see enemies from three days away.', 'Ancient Arabian Legend', 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80', 1),
('Al-Mi''raj', 'المعراج', 'Legendary Creature', 'A yellow rabbit-like creature with a single black spiraled horn.', 'The Wonders of Creation', 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&q=80', 2),
('The Qareen', 'قرين', 'Jinn', 'A spiritual double that whispers temptations to its human host.', 'Islamic Tradition', 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&q=80', 2),
('Dandan', 'دندان', 'Monster', 'An enormous sea monster capable of swallowing ships whole.', 'One Thousand and One Nights', 'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&q=80', 4),
('Si''lat', 'سعلات', 'Jinn', 'Expert shapeshifters who lead men astray in the wilderness.', 'Bedouin Folklore', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80', 3),
('Buraq', 'براق', 'Legendary Creature', 'A magnificent winged creature that carried the Prophet on the Night Journey.', 'Islamic Tradition', 'https://images.unsplash.com/photo-1534773728080-33d31da27ae5?auto=format&fit=crop&q=80', 1),
('Scheherazade', 'شهرزاد', 'Folk Tale', 'The legendary storyteller who preserved her life through 1001 nights.', 'One Thousand and One Nights', 'https://images.unsplash.com/photo-1519750157634-b6d493a0f77c?auto=format&fit=crop&q=80', 1),
('The Fisherman''s Jinni', 'جني الصياد', 'Folk Tale', 'A jinni imprisoned in a copper jar for centuries.', 'One Thousand and One Nights', 'https://images.unsplash.com/photo-1520638023380-0dad347ed734?auto=format&fit=crop&q=80', 1),
('Hinn', 'حن', 'Jinn', 'Ancient beings associated with shadows that existed before jinn.', 'Pre-Islamic Cosmography', 'https://images.unsplash.com/photo-1505506819785-46fd28d0198d?auto=format&fit=crop&q=80', 2);
