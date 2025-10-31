import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  ComposedChart,
} from "recharts";
import "./ReportsPage.css";
import { useLanguage } from "../context/LanguageContext";

export default function ReportsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const { t } = useLanguage();

  useEffect(() => {
    fetch("http://localhost:5000/api")
      .then((res) => res.json())
      .then((json) => setData(json))
      .catch((err) => console.error("Error loading reports:", err));
  }, []);
  // Always define derived arrays with safe fallbacks so hooks are never conditional
  const {
    trends = [],
    fleetStatus = [],
    monthlyMaintenance = [],
    slaCompliance = [],
    mtbf = [],
  } = data || {};
  const PIE_COLORS = useMemo(
    () => (fleetStatus || []).map((d) => d.color),
    [fleetStatus]
  );
  const localizedTrends = useMemo(
    () =>
      (trends || []).map((item) => ({
        ...item,
        label: item.labelKey ? t(item.labelKey, item.params) : t(item.label),
      })),
    [trends, t]
  );
  const localizedFleetStatus = useMemo(
    () =>
      (fleetStatus || []).map((item) => ({
        ...item,
        name: item.nameKey ? t(item.nameKey) : t(item.name),
      })),
    [fleetStatus, t]
  );
  const localizedMonthlyMaintenance = useMemo(
    () =>
      (monthlyMaintenance || []).map((item) => ({
        ...item,
        month: t(item.month),
      })),
    [monthlyMaintenance, t]
  );
  const localizedSlaCompliance = useMemo(
    () =>
      (slaCompliance || []).map((item) => ({
        ...item,
        month: t(item.month),
      })),
    [slaCompliance, t]
  );
  const localizedMtbf = useMemo(
    () =>
      (mtbf || []).map((item) => ({
        ...item,
      })),
    [mtbf]
  );

  return (
    <div className="reports-page-wrapper">
      <header className="reports-header">
        <button className="back-link" onClick={() => navigate(-1)}>
          &larr;
        </button>
        <div>
          <h1>{t("Analytics & Reports")}</h1>
          <p>{t("Comprehensive insights into your metro fleet operations")}</p>
        </div>
        <button className="export-btn">{t("Export Report")}</button>
      </header>

      {data ? (
        <>
          <section className="panel key-trends">
            <h2 className="section-title">{t("Key Trends")}</h2>
            <div className="trend-cards">
              {localizedTrends.map((trend, i) => (
                <div key={i} className={`trend-card ${trend.type}`}>
                  {trend.label}
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="two-col">
              <div className="chart-box">
                <h3>{t("Fleet Status Distribution")}</h3>
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={localizedFleetStatus}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {fleetStatus.map((entry, index) => (
                          <Cell key={index} fill={PIE_COLORS[index]} />
                        ))}
                      </Pie>
                      <RTooltip formatter={(v, name) => [v, name]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="chart-box">
                <h3>{t("Monthly Maintenance Costs (₹L)")}</h3>
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={localizedMonthlyMaintenance}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <RTooltip formatter={(v) => `₹${v}.0L`} />
                      <Bar
                        dataKey="cost"
                        fill="#074b85"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="two-col">
              <div className="chart-box">
                <h3>{t("SLA Compliance (%)")}</h3>
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <LineChart data={localizedSlaCompliance}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis domain={[80, 100]} />
                      <RTooltip />
                      <Line
                        type="monotone"
                        dataKey="sla"
                        stroke="#0a8f3f"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        name={t("SLA Compliance (%)")}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="chart-box">
                <h3>{t("Mean Time Between Failures (Hours)")}</h3>
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <ComposedChart data={localizedMtbf}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="train"
                        angle={-20}
                        textAnchor="end"
                        height={50}
                        interval={0}
                      />
                      <YAxis />
                      <RTooltip />
                      <Legend />
                      <Bar
                        dataKey="actual"
                        fill="#017d86"
                        radius={[4, 4, 0, 0]}
                        name={t("Actual MTBF")}
                      />
                      <Bar
                        dataKey="baseline"
                        fill="#ff8a22"
                        radius={[4, 4, 0, 0]}
                        name={t("Baseline MTBF")}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : (
        <p>{t("Loading reports...")}</p>
      )}
    </div>
  );
}
