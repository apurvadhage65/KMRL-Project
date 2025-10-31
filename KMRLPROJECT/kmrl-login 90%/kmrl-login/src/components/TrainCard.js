import React from "react";
import { useLanguage } from "../context/LanguageContext";

const TrainCard = ({ train, onClick, number }) => {
  const { t } = useLanguage();
  // Produce zero-padded code like T001, T012, T120 based on sequence number
  const code = `T${String(number).padStart(3, "0")}`;
  return (
    <div className="train-card simple" onClick={onClick}>
      <div className="train-header only-name">
        <h3>
          🚆 {t("Train")} {code}
        </h3>
      </div>
    </div>
  );
};

export default TrainCard;
