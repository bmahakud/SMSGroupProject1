import React from "react";
import { Calculator } from "lucide-react";
import { ManualCalculationResponse } from "../lib/api";
import { DownloadPDFButton } from "./common/DownloadPDFButton";
import { exportPdfReport } from "../utils/pdfExport";

interface MonthlyTaskBreakdownProps {
  calculationResult?: ManualCalculationResponse | null;
}

export const MonthlyTaskBreakdown: React.FC<
  MonthlyTaskBreakdownProps
> = ({ calculationResult }) => {
  if (!calculationResult) {
    return (
      <div
        className="glass-panel"
        style={{
          padding: "1.5rem",
          border:
            "1px solid rgba(0, 210, 255, 0.2)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
          }}
        >
          <Calculator
            size={20}
            color="var(--accent-cyan)"
          />

          <h3
            style={{
              margin: 0,
              color: "#0f172a",
              fontSize: "1.05rem",
              fontWeight: 800,
            }}
          >
            Calculated Monthly Task Hours Breakdown
          </h3>
        </div>

        <p
          style={{
            marginTop: "0.75rem",
            color: "var(--text-muted)",
            fontSize: "0.8rem",
          }}
        >
          Monthly task calculations will appear here
          after planning data is available.
        </p>
      </div>
    );
  }

  const monthlyCalculations =
    calculationResult.monthly_calculations || [];

  const tasks =
    monthlyCalculations.length > 0
      ? monthlyCalculations[0].tasks
      : [];

  const inputs = calculationResult.inputs;

  const annualHours =
    inputs?.annual_hours || 0;

  const year =
    inputs?.year || new Date().getFullYear();

  const daysInYear =
    inputs?.total_days_in_year || 365;

  const dailyAvailableHours =
    inputs?.daily_available_hours || 0;

  const handleExportMonthlyBreakdownPdf = async () => {
    const bodyRows = monthlyCalculations.map((month) => [
      month.month,
      `${month.days_in_month}d`,
      month.monthly_available_hours.toLocaleString(),
      ...tasks.map((task) => {
        const found = month.tasks.find((item) => item.id === task.id);
        return (found?.monthly_hours ?? 0).toLocaleString();
      }),
    ]);

    const footRow = [
      "TOTAL ANNUAL",
      `${daysInYear}d`,
      annualHours.toLocaleString(),
      ...tasks.map((task) => {
        const annualTaskTotal = monthlyCalculations.reduce((total, month) => {
          const found = month.tasks.find((item) => item.id === task.id);
          return total + (found?.monthly_hours || 0);
        }, 0);
        return Math.round(annualTaskTotal).toLocaleString();
      }),
    ];

    const colStyles: Record<number, { halign?: "left" | "center" | "right"; fontStyle?: "normal" | "bold" }> = {
      0: { halign: "left", fontStyle: "bold" },
      1: { halign: "center" },
      2: { halign: "right", fontStyle: "bold" },
    };
    tasks.forEach((_, idx) => {
      colStyles[3 + idx] = { halign: "right" };
    });

    const isWide = tasks.length > 5;

    await exportPdfReport({
      title: "Capacity Planning Summary — Monthly Task Hours Breakdown",
      subtitle: "Plant-wide Annual Available Capacity & Monthly Department Task Hours Breakdown (All 12 Months)",
      fileName: `SMS_Capacity_Summary_${year}.pdf`,
      reportId: `CAP-SUM-${year}`,
      orientation: isWide ? "landscape" : "portrait",
      planningPeriod: `Planning Year ${year} (${daysInYear} days)`,
      filters: [
        { label: "Planning Year", value: String(year) },
        { label: "Departments / Tasks", value: String(tasks.length) },
        { label: "Formula", value: `Annual Task Hours / ${daysInYear} x Days in Month` },
      ],
      sections: [
        {
          type: "kpiGrid",
          title: "Plant-Wide Annual Capacity Summary",
          columns: 3,
          items: [
            {
              label: "Annual Plant Hours",
              value: `${annualHours.toLocaleString()} hrs`,
              subtext: `Total capacity for ${year}`,
              accentColor: [2, 132, 199],
            },
            {
              label: "Daily Available Hours",
              value: `${dailyAvailableHours.toFixed(2)} hrs/day`,
              subtext: `Based on ${daysInYear} days/year`,
              accentColor: [5, 150, 105],
            },
            {
              label: "Planning Year",
              value: `${year}`,
              subtext: inputs?.is_leap_year ? "Leap Year (366 days)" : "Standard Year (365 days)",
              accentColor: [15, 53, 84],
            },
          ],
        },
        {
          type: "table",
          title: "Calculated Monthly Task Hours Breakdown (Jan - Dec)",
          fontSize: isWide ? 7.5 : 8.0,
          head: [[
            "Month",
            "Days",
            "Monthly Avl (hrs)",
            ...tasks.map((task) => `${task.name} (hrs)`),
          ]],
          body: bodyRows,
          foot: [footRow],
          columnStyles: colStyles,
        },
        {
          type: "callout",
          title: "Calculation Methodology",
          tone: "info",
          lines: [
            `Task-Based Formula: Annual Task Hours / ${daysInYear} days x Days in Month`,
            `Departments included: ${tasks.map((t) => t.name).join(", ") || "None"}`,
          ],
        },
      ],
    });
  };

  return (
    <div
      className="glass-panel"
      style={{
        padding: "1.25rem",
        background:
          "#ffffff",
        borderRadius: "10px",
        border:
          "1px solid #cbd5e1",
        boxShadow: "0 4px 15px rgba(0, 0, 0, 0.04)",
      }}
    >
      {/* HEADER */}

      <div
        style={{
          display: "flex",
          justifyContent:
            "space-between",
          alignItems: "center",
          marginBottom: "1rem",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
          }}
        >
          <Calculator
            size={20}
            color="var(--accent-emerald)"
          />

          <div>
            <h3
              style={{
                margin: 0,
                fontSize: "1.05rem",
                fontWeight: 800,
                color: "#0f172a",
              }}
            >
              Calculated Monthly Task Hours
              Breakdown
            </h3>

            <span
              style={{
                fontSize: "0.7rem",
                color:
                  "var(--text-muted)",
              }}
            >
              Planning Year: {year}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              background:
                "#f1f5f9",
              padding:
                "0.35rem 0.75rem",
              borderRadius: "6px",
              border:
                "1px solid #cbd5e1",
              color:
                "#0284c7",
              fontSize: "0.72rem",
            }}
          >
            <strong>
              Task-Based Formula:
            </strong>{" "}
            Annual Task Hours ÷ {daysInYear} ×
            Days in Month
          </div>

          <DownloadPDFButton
            onExport={handleExportMonthlyBreakdownPdf}
            label="Download PDF"
            title="Download Capacity Planning Summary as PDF"
          />
        </div>
      </div>

      {/* SUMMARY INFO */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(3, 1fr)",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <div
          style={{
            padding: "0.75rem",
            borderRadius: "8px",
            background:
              "#f8fafc",
            border:
              "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              fontSize: "0.65rem",
              color:
                "var(--text-muted)",
            }}
          >
            ANNUAL PLANT HOURS
          </div>

          <div
            style={{
              fontSize: "1.1rem",
              fontWeight: 800,
              color:
                "var(--accent-cyan)",
              marginTop: "0.2rem",
            }}
          >
            {annualHours.toLocaleString()} hrs
          </div>
        </div>

        <div
          style={{
            padding: "0.75rem",
            borderRadius: "8px",
            background:
              "#f8fafc",
            border:
              "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              fontSize: "0.65rem",
              color:
                "var(--text-muted)",
            }}
          >
            DAILY AVAILABLE
          </div>

          <div
            style={{
              fontSize: "1.1rem",
              fontWeight: 800,
              color:
                "var(--accent-emerald)",
              marginTop: "0.2rem",
            }}
          >
            {dailyAvailableHours.toFixed(
              2
            )}{" "}
            hrs/day
          </div>
        </div>

        <div
          style={{
            padding: "0.75rem",
            borderRadius: "8px",
            background:
              "#f8fafc",
            border:
              "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              fontSize: "0.65rem",
              color:
                "var(--text-muted)",
            }}
          >
            PLANNING YEAR
          </div>

          <div
            style={{
              fontSize: "1.1rem",
              fontWeight: 800,
              color: "#0f172a",
              marginTop: "0.2rem",
            }}
          >
            {year}
          </div>
        </div>
      </div>

      {/* TABLE */}

      <div
        style={{
          overflowX: "auto",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse:
              "collapse",
            fontSize: "0.8rem",
          }}
        >
          <thead>
            <tr
              style={{
                background:
                  "#f1f5f9",
                borderBottom:
                  "2px solid #cbd5e1",
              }}
            >
              <th
                style={{
                  padding:
                    "0.75rem",
                  textAlign: "left",
                  color:
                    "#334155",
                  fontWeight: 700,
                }}
              >
                MONTH
              </th>

              <th
                style={{
                  padding:
                    "0.75rem",
                  textAlign: "center",
                  color:
                    "#334155",
                  fontWeight: 700,
                }}
              >
                DAYS
              </th>

              <th
                style={{
                  padding:
                    "0.75rem",
                  textAlign: "right",
                  color:
                    "var(--accent-emerald)",
                }}
              >
                MONTHLY AVL
                <br />
                <span
                  style={{
                    fontSize:
                      "0.65rem",
                  }}
                >
                  HRS
                </span>
              </th>

              {tasks.map((task) => (
                <th
                  key={task.id}
                  style={{
                    padding:
                      "0.75rem",
                    textAlign:
                      "right",
                    color:
                      "var(--accent-cyan)",
                    whiteSpace:
                      "nowrap",
                  }}
                >
                  {task.name.toUpperCase()}
                  <br />
                  <span
                    style={{
                      fontSize:
                        "0.65rem",
                    }}
                  >
                    HRS
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {monthlyCalculations.map(
              (month, index) => (
                <tr
                  key={month.month}
                  style={{
                    borderBottom:
                      "1px solid #e2e8f0",
                    background:
                      index % 2 === 0
                        ? "#ffffff"
                        : "#f8fafc",
                  }}
                >
                  <td
                    style={{
                      padding:
                        "0.65rem 0.75rem",
                      fontWeight: 700,
                      color:
                        "#0f172a",
                    }}
                  >
                    {month.month}
                  </td>

                  <td
                    style={{
                      padding:
                        "0.65rem 0.75rem",
                      textAlign:
                        "center",
                      color:
                        "#0f172a",
                      fontWeight: 600,
                    }}
                  >
                    {month.days_in_month}d
                  </td>

                  <td
                    style={{
                      padding:
                        "0.65rem 0.75rem",
                      textAlign:
                        "right",
                      fontWeight: 800,
                      color:
                        "var(--accent-emerald)",
                    }}
                  >
                    {month.monthly_available_hours.toLocaleString()}
                  </td>

                  {month.tasks.map(
                    (task) => (
                      <td
                        key={task.id}
                        style={{
                          padding:
                            "0.65rem 0.75rem",
                          textAlign:
                            "right",
                          color:
                            "var(--text-main)",
                        }}
                      >
                        {task.monthly_hours.toLocaleString()}
                      </td>
                    )
                  )}
                </tr>
              )
            )}
          </tbody>

          {/* TOTAL */}

          <tfoot>
            <tr
              style={{
                background:
                  "#e0f2fe",
                borderTop:
                  "2px solid #0284c7",
              }}
            >
              <td
                style={{
                  padding:
                    "0.75rem",
                  fontWeight: 800,
                  color: "#0f172a",
                }}
              >
                TOTAL ANNUAL
              </td>

              <td
                style={{
                  padding:
                    "0.75rem",
                  textAlign:
                    "center",
                  fontWeight: 800,
                  color:
                    "#0284c7",
                }}
              >
                {daysInYear}d
              </td>

              <td
                style={{
                  padding:
                    "0.75rem",
                  textAlign:
                    "right",
                  fontWeight: 800,
                  color:
                    "var(--accent-emerald)",
                }}
              >
                {annualHours.toLocaleString()}
              </td>

              {tasks.map(
                (task) => {
                  const annualTaskTotal =
                    monthlyCalculations.reduce(
                      (
                        total,
                        month
                      ) => {
                        const found =
                          month.tasks.find(
                            (item) =>
                              item.id ===
                              task.id
                          );

                        return (
                          total +
                          (found?.monthly_hours ||
                            0)
                        );
                      },
                      0
                    );

                  return (
                    <td
                      key={
                        task.id
                      }
                      style={{
                        padding:
                          "0.75rem",
                        textAlign:
                          "right",
                        fontWeight:
                          800,
                        color:
                          "var(--accent-cyan)",
                      }}
                    >
                      {Math.round(
                        annualTaskTotal
                      ).toLocaleString()}
                    </td>
                  );
                }
              )}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default MonthlyTaskBreakdown;