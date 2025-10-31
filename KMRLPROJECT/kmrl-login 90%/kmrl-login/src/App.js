import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import LoginPage from "./components/LoginPage.js";
import ForgotPasswordPage from "./components/ForgotPasswordPage.js";
import DashboardPage from "./components/DashboardPage.js";
import GeneratePlanFile from "./components/GeneratePlanFile.js";
import ReportsPage from "./components/ReportsPage.js";
import WelcomePage from "./components/WelcomePage.js";
import SignUpPage from "./components/SignUpPage.js";
import ProgressPage from "./components/ProgressPage.js";
import RecommendedPlan from "./components/RecommendedPlan.js";
import SettingsPage from "./components/SettingsPage.js";
import FleetStatusDashboard from "./components/FleetStatusDashboard.js";
import HistoryPage from "./components/HistoryPage.js";
// Corrected Footer import path (was pointing to ./Footer/Footer.js which doesn't exist at root)
import Footer from "./components/Footer/Footer";
import LanguageToggle from "./components/LanguageToggle";

function App() {
  return (
    <Router>
      <div
        className="app-shell"
        style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
      >
        <LanguageToggle />
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/fleet-status" element={<FleetStatusDashboard />} />
            <Route path="/generate-plan" element={<GeneratePlanFile />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/recommended-plan" element={<RecommendedPlan />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
