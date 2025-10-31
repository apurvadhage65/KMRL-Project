import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./LoginPage.css";
import kmrlLogo from "../assets/kmrl-logo.jpeg";
import { useLanguage } from "../context/LanguageContext";

export default function LoginPage() {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { language, t } = useLanguage();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch("http://localhost:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("userId", data.userId);
        navigate("/dashboard"); // redirect
      } else {
        setError(data.message || t("Invalid credentials"));
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(t("Server error. Please try again later."));
    }
  };

  const cardClassName = `login-card ${
    language === "ml" ? "malayalam-active" : ""
  }`;

  return (
    <div className="app-background">
      <div className="login-container">
        <header>
          <img src={kmrlLogo} alt="KMRL Logo" className="logo" />
        </header>

        <div className={cardClassName}>
          <h2>{t("Supervisor Login")}</h2>
          <form onSubmit={handleLogin}>
            <label>
              {t("Username / Employee ID")}
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder={t("Enter your ID")}
                required
              />
            </label>
            <label>
              {t("Password")}
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Enter your password")}
                required
              />
            </label>
            {error && (
              <div style={{ color: "#c62828", fontSize: ".85rem" }}>
                {error}
              </div>
            )}
            <button type="submit">{t("Login")}</button>
          </form>

          <div className="forgot">
            <Link to="/forgot-password">{t("Forgot Password?")}</Link>
          </div>

          <div className="register">
            {t("Don't have an account?")}{" "}
            <Link to="/signup">{t("Sign Up")}</Link>
          </div>
        </div>

        <footer>{t("© Kochi Metro Rail Limited")}</footer>
      </div>
    </div>
  );
}
