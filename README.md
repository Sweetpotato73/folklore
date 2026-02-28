# 🌙 Folklore Archive

**The Digital Keeper of Ancient Sands**

The **Folklore Archive** is a high-end, interactive web application dedicated to preserving the rich tapestry of Arabic folklore, legendary creatures, jinn, and mythical tales. Designed with a premium, immersive aesthetic, it serves as a bridge between ancient oral traditions and modern digital preservation.

### ✨ Features
- **Mythical Grid**: A standardized, professional card system for exploring legends by category, danger level, and origin.
- **Lore-Rich Archives**: Detailed pages for each entity, featuring descriptions, categories, and community "Scholar's Notes."
- **Scholar's Notes**: A community-driven interpretative space where verified users can contribute their own findings.
- **Artist's Gallery**: A curated space where scholars/artists can submit their own artwork interpretations of legendary beings.
- **Admin Dashboard**: A robust administrative panel for moderation, legend inscription, and community submission review.
- **Inscriptions to Archives**: Admins can "Inscribe" community artwork into the official legend database with a single click.

### 🛠️ Tech Stack
- **Frontend**: React (Vite), Tailwind CSS, Framer Motion (Animations), Lucide React (Icons).
- **Backend**: Supabase (PostgreSQL, Storage, Auth, Realtime).
- **Styling**: Vanilla CSS and Tailwind for high-fidelity interactive elements.

### 🚀 Getting Started
1. **Clone the Repo**:
   ```bash
   git clone <your-repo-url>
   cd Ramadan
   ```
2. **Setup Supabase**:
   - Create a project on [Supabase](https://supabase.com).
   - Run the provided `MASTER_SETUP.sql` in your SQL Editor.
   - Configure Storage Buckets: `artworks-images` and `legends-images` (make them Public).
3. **Environment**:
   - Create a `.env` file with your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. **Run Local Dev**:
   ```bash
   npm install
   npm run dev
   ```

### 🕌 Inscriptions & Lore
Project code and assets are meticulously structured for scalability and academic-level presentation.
