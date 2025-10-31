import React from "react";
import { useLanguage } from "../context/LanguageContext";

const LanguageToggle = () => {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <div className="language-toggle-fixed">
      <button onClick={toggleLanguage} className="language-toggle-btn">
        {language === "en" ? t("Malayalam") : t("English")}
      </button>
    </div>
  );
};

export default LanguageToggle;
