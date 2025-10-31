/* eslint-disable no-unused-vars, no-useless-computed-key */
import React from "react";
import { useNavigate } from "react-router-dom";
import "./LoginPage.css";
// Corrected path to Footer styles (moved into Footer subfolder)
import "./Footer/Footer.css";
import kmrlLogo from "../assets/kmrl-logo.jpeg";
import { useLanguage } from "../context/LanguageContext";

// Restored original per-letter animated Welcome Page
export default function WelcomePage() {
  const navigate = useNavigate();
  const { t, currentLanguage } = useLanguage();

  const prefix = t("WELCOME TO");
  const product = t("नियोजनAI !");
  const fullHeading = `${prefix} ${product}`;

  return (
    <div className="app-background welcome-dim">
      <div
        className="animated-hero dark-hero"
        role="main"
        aria-label={fullHeading}
      >
        <header className="animated-hero-header">
          <img src={kmrlLogo} alt="KMRL Logo" className="logo" />
        </header>
        <h1 className="mega-title plain-welcome-text" aria-label={fullHeading}>
          <span className="line-block no-effects">{prefix}</span>
          <span className="line-block no-effects">{product}</span>
        </h1>
        <div className="hero-actions-bar dark-actions">
          <p className="welcome-subline hero-tagline">
            {t(
              "AI-Driven Train Induction Planning & Scheduling for Kochi Metro"
            )}
          </p>
          <button
            className="dark-btn-primary"
            onClick={() => navigate("/login")}
          >
            {t("Login")}
          </button>
          <button
            className="dark-btn-secondary"
            onClick={() => navigate("/signup")}
          >
            {t("Sign Up")}
          </button>
        </div>
        <footer className="hero-footer dark-footer">
          {t("© Kochi Metro Rail Limited")}
        </footer>
      </div>
    </div>
  );
}
