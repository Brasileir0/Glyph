import { BrowserRouter as Router, Route, Routes, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion"; 
import Home from "./Home";
import SignIn from "./Signin";
import LogIn from "./Login";
import Dashboard from "./Dashboard";
import Campaign from "./Campaign";
import Characters from "./Characters";
import Items from "./Items";
import Spells from "./Spells";
import Talents from "./Talents";
import CampaignDetail from "./CampaignDetail";
import Navbar from "./components/Navbar";

function AnimatedRoutes() {
  const location = useLocation();
  
  const dashboardRoutes = ["/Dashboard", "/Campaign", "/Characters", "/Items", "/Spells", "/Talents", "/CampaignDetail"];
  const isDashboard = dashboardRoutes.some(route => location.pathname.startsWith(route));
  const shouldShowNavbar = !isDashboard;

  return (
    <>
      <AnimatePresence>
        {shouldShowNavbar && (
          <motion.div
            key="navbar-fade"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <Navbar />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
           <Route path="/" element={<Home />} />
           <Route path="/Home" element={<Home />} />
           <Route path="/SignIn" element={<SignIn />} />
           <Route path="/LogIn" element={<LogIn />} />
           <Route path="/Dashboard" element={<Dashboard />} />
           <Route path="/Campaign" element={<Campaign />} />
           <Route path="/Characters" element={<Characters />} />
           <Route path="/Items" element={<Items />} />
           <Route path="/Spells" element={<Spells />} />
           <Route path="/Talents" element={<Talents />} />
           <Route path="/CampaignDetail/:id" element={<CampaignDetail />} />
        </Routes>
      </AnimatePresence>
    </>
  );
}

function App() {
  return (
    <Router>
      <AnimatedRoutes />
    </Router>
  );
}

export default App;