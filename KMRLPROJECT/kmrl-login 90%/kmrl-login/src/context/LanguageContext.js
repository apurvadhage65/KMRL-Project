import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translations } from "../i18n/translations";

const LanguageContext = createContext({
  language: "en",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (text, options) => text,
});

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    if (typeof window === "undefined") return "en";
    return localStorage.getItem("kmrl-language") || "en";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("kmrl-language", language);
    }
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === "en" ? "ml" : "en"));
  };

  const t = (text, options = {}) => {
    if (!text) return text;
    const entry = translations[language]?.[text];
    if (typeof entry === "function") {
      return entry(options);
    }
    if (entry !== undefined) return entry;
    if (language === "en") return text;
    const fallback = translations.en?.[text];
    return fallback || text;
  };

  const value = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t }),
    [language]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
