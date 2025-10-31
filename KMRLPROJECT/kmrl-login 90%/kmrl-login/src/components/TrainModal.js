import React, { useState, useMemo } from "react";
import { useLanguage } from "../context/LanguageContext";

const TABS = [
  { id: "maintenance", labelKey: "Maintainance" },
  { id: "job-card-status", labelKey: "Job Card Status" },
  { id: "branding-hours", labelKey: "Branding Hours" },
  { id: "mileage", labelKey: "Mileage" },
  { id: "cleaning-slots", labelKey: "Cleaning Slots" },
  { id: "stabling-score", labelKey: "Stabling Score" },
  { id: "decision", labelKey: "Decision" },
];

const TrainModal = ({ train, onClose, historySeries = [], loadingHistory }) => {
  const [activeTab, setActiveTab] = useState(TABS[0].id);
  const { t } = useLanguage();

  if (!train) return null;

  // Simple date formatter: fall back to raw string if parsing fails
  const formatDate = (value) => {
    if (!value) return "-";
    const d = new Date(value);
    if (isNaN(d)) return value; // fall back to raw if unparsable
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const renderContent = () => {
    switch (activeTab) {
      case "maintenance":
        return (
          <div className="fitness-metrics">
            {loadingHistory && <p>{t("Loading history...")}</p>}
            {!loadingHistory && historySeries.length === 0 && (
              <p>{t("No historical records found")}</p>
            )}
            {!loadingHistory &&
              historySeries.map((row, idx) => (
                <div className="fitness-row" key={idx}>
                  <span className="fitness-label">{formatDate(row.date)}</span>
                  <span className="fitness-value">
                    RS:{row.fitness_rs_days ?? "-"} / SIG:
                    {row.fitness_sig_days ?? "-"} / TEL:
                    {row.fitness_tel_days ?? "-"}
                  </span>
                </div>
              ))}
          </div>
        );
      case "job-card-status":
        return (
          <ul className="history-list">
            {loadingHistory && <li>{t("Loading history...")}</li>}
            {!loadingHistory &&
              historySeries.map((row, i) => (
                <li key={i}>
                  {row.date}: {row.job_card_status || t("N/A")}
                </li>
              ))}
          </ul>
        );
      case "branding-hours":
        return (
          <ul className="history-list">
            {loadingHistory && <li>{t("Loading history...")}</li>}
            {!loadingHistory &&
              historySeries.map((row, i) => (
                <li key={i}>
                  {row.date}: {row.branding_hours ?? 0}
                </li>
              ))}
          </ul>
        );
      case "mileage":
        return (
          <ul className="history-list">
            {loadingHistory && <li>{t("Loading history...")}</li>}
            {!loadingHistory &&
              historySeries.map((row, i) => (
                <li key={i}>
                  {row.date}: {row.mileage_km ?? 0} km
                </li>
              ))}
          </ul>
        );
      case "cleaning-slots":
        return (
          <ul className="history-list">
            {loadingHistory && <li>{t("Loading history...")}</li>}
            {!loadingHistory &&
              historySeries.map((row, i) => (
                <li key={i}>
                  {row.date}: {row.cleaning_slots ?? 0}
                </li>
              ))}
          </ul>
        );
      case "stabling-score":
        return (
          <ul className="history-list">
            {loadingHistory && <li>{t("Loading history...")}</li>}
            {!loadingHistory &&
              historySeries.map((row, i) => (
                <li key={i}>
                  {row.date}: {row.stabling_score ?? 0}
                </li>
              ))}
          </ul>
        );
      case "decision":
        return (
          <ul className="history-list">
            {loadingHistory && <li>{t("Loading history...")}</li>}
            {!loadingHistory &&
              historySeries.map((row, i) => (
                <li key={i}>
                  {row.date}: {row.decision || t("N/A")}
                </li>
              ))}
          </ul>
        );
      default:
        return null;
    }
  };

  const currentTab = useMemo(
    () => TABS.find((tab) => tab.id === activeTab)?.labelKey,
    [activeTab]
  );

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-button" onClick={onClose}>
          &times;
        </span>
        <div className="modal-header-section">
          <div className="back-button-container">
            <button className="back-button" onClick={onClose}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 18L9 12L15 6"
                  stroke="#555"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div className="modal-title-container">
              <h3>
                {t("Historical Data for")} {t("Train")}{" "}
                {`T${String(train.sequenceNumber || 0).padStart(3, "0")}`}
              </h3>
            </div>
          </div>
          {/* back-button-container */}
          {/* Status badge removed as requested */}
        </div>

        {/* Summary cards removed as per request */}

        <div className="tabs-navigation">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              data-tab={tab.id}
              className={`tab-button ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        <div className="modal-content-section">
          <h3>{currentTab ? t(currentTab) : ""}</h3>
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default TrainModal;
