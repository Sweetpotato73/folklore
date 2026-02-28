import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import LegendDetail from './pages/LegendDetail';
import Gallery from './pages/Gallery';
import Admin from './pages/Admin';
import Auth from './pages/Auth';

function App() {
    return (
        <Router>
            <div className="flex flex-col min-h-screen">
                <Navbar />
                <main className="flex-grow">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/legend/:id" element={<LegendDetail />} />
                        <Route path="/gallery" element={<Gallery />} />
                        <Route path="/admin/*" element={<Admin />} />
                        <Route path="/auth" element={<Auth />} />
                    </Routes>
                </main>
                <Footer />
            </div>
        </Router>
    );
}

export default App;
