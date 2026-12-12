import React, { useEffect, useState } from "react";
import {
  Clock,
  Layers,
  Save,
  CheckCircle,
  Sliders,
  Plus,
  Trash2,
  Bookmark,
  FolderCheck,
  RefreshCw,
} from "lucide-react";

import {
  calculateManualPlanning,
  fetchManualConfig,
  ManualCalculationResponse,
  CapacityPlan,
  fetchCapacityPlans,
  saveCapacityPlan,
  activateCapacityPlan,
  deleteCapacityPlan,
} from "../lib/api";
import { MonthlyTaskBreakdown } from "./MonthlyTaskBreakdown";
import { DownloadPDFButton } from "./common/DownloadPDFButton";
import { exportPdfReport, PdfReportSection } from "../utils/pdfExport";

export interface DepartmentTaskInput {
  id: string;
  name: string;
  category: string;
  hours: number;
}

export const INITIAL_TASKS: DepartmentTaskInput[] = [
  {
    id: "welding",
    name: "Welding",
    category: "Heavy Fabrication",
    hours: 25000,
  },
  {
    id: "machining",
    name: "Machining",
    category: "Precision Turning & Milling",
    hours: 32000,
  },
  {
    id: "assembly",
    name: "Assembly",
    category: "Plant Equipment Assembly",
    hours: 22000,
  },
  {
    id: "rr",
    name: "Roll Repair (R&R)",
    category: "Refurbishment & Reconditioning",
    hours: 18000,
  },
  {
    id: "plating",
    name: "Plating",
    category: "Surface Treatment & Chrome",
    hours: 15000,
  },
];

export interface ManualInputPanelProps {
  onInputsChange?: (
    annualHours: number,
    tasks: DepartmentTaskInput[]
  ) => void;

  onCalculationResultChange?: (
    result: ManualCalculationResponse | null
  ) => void;
}

export const ManualInputPanel: React.FC<ManualInputPanelProps> = ({
  onInputsChange,
  onCalculationResultChange,
}) => {
  const initialTotalTaskHours = INITIAL_TASKS.reduce(
    (sum, task) => sum + task.hours,
    0
  );

  const [annualHours, setAnnualHours] = useState<number>(
    initialTotalTaskHours
  );

  const [year, setYear] = useState<number>(2026);

  const [tasks, setTasks] =
    useState<DepartmentTaskInput[]>(INITIAL_TASKS);

  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved"
  >("idle");

  const [calculationResult, setCalculationResult] =
    useState<ManualCalculationResponse | null>(null);

  const [isCalculating, setIsCalculating] =
    useState<boolean>(false);

  /* Capacity Plan Version Storage State */
  const [plans, setPlans] = useState<CapacityPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [showNewPlanModal, setShowNewPlanModal] = useState<boolean>(false);
  const [newPlanNameInput, setNewPlanNameInput] = useState<string>("");

  const loadPlans = async () => {
    try {
      const res = await fetchCapacityPlans();
      if (res && res.plans && res.plans.length > 0) {
        setPlans(res.plans);
        const activeId = res.active_plan_id || res.plans[0].plan_id;
        setActivePlanId(activeId);

        const activePlan = res.plans.find(p => p.plan_id === activeId) || res.plans[0];
        if (activePlan && activePlan.tasks && activePlan.tasks.length > 0) {
          setTasks(activePlan.tasks);
          setYear(activePlan.year || 2026);
          const total = activePlan.tasks.reduce(
            (sum: number, task: DepartmentTaskInput) => sum + (Number(task.hours) || 0),
            0
          );
          setAnnualHours(total);
        }
      }
    } catch (err) {
      console.warn("Unable to load stored capacity plans:", err);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const handleSelectPlan = async (planId: string) => {
    if (planId === activePlanId) return;
    setSaveStatus("saving");
    const ok = await activateCapacityPlan(planId);
    if (ok) {
      setActivePlanId(planId);
      const selected = plans.find(p => p.plan_id === planId);
      if (selected && selected.tasks) {
        setTasks(selected.tasks);
        setYear(selected.year || 2026);
        const total = selected.tasks.reduce(
          (sum: number, task: DepartmentTaskInput) => sum + (Number(task.hours) || 0),
          0
        );
        setAnnualHours(total);
      }
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
      loadPlans();
    } else {
      setSaveStatus("idle");
    }
  };

  const handleSaveCurrentPlan = async () => {
    setSaveStatus("saving");
    const currentPlan = plans.find(p => p.plan_id === activePlanId);
    const res = await saveCapacityPlan({
      plan_id: activePlanId || undefined,
      name: currentPlan?.name || `Capacity Plan ${year}`,
      year,
      tasks,
      is_new: false,
    });

    if (res && res.status === "success") {
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
      loadPlans();
    } else {
      setSaveStatus("idle");
    }
  };

  const handleCreateNewPlan = async () => {
    if (!newPlanNameInput.trim()) return;
    setSaveStatus("saving");
    const res = await saveCapacityPlan({
      name: newPlanNameInput.trim(),
      year,
      tasks,
      is_new: true,
    });

    if (res && res.status === "success" && res.plan) {
      setNewPlanNameInput("");
      setShowNewPlanModal(false);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
      loadPlans();
    } else {
      setSaveStatus("idle");
    }
  };

  const handleDeletePlan = async (planId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this capacity plan?")) return;
    const ok = await deleteCapacityPlan(planId);
    if (ok) {
      loadPlans();
    }
  };

  /*
   * ---------------------------------------------------------
   * KEEP ANNUAL HOURS IN SYNC WITH TASK HOURS
   * ---------------------------------------------------------
   */

  useEffect(() => {
    const totalTaskHours = tasks.reduce(
      (sum, task) => sum + (Number(task.hours) || 0),
      0
    );

    if (totalTaskHours !== annualHours) {
      setAnnualHours(totalTaskHours);
    }
  }, [tasks, annualHours]);

  /*
   * ---------------------------------------------------------
   * CALCULATE PLANNING DATA
   *
   * IMPORTANT:
   * The result is NOT displayed here anymore.
   *
   * It is passed to Summary through:
   * onCalculationResultChange()
   * ---------------------------------------------------------
   */

  useEffect(() => {
    let isMounted = true;

    async function runCalculation() {
      setIsCalculating(true);

      try {
        const totalTaskHours = tasks.reduce(
          (sum, task) => sum + (Number(task.hours) || 0),
          0
        );

        const effectiveAnnualHours =
          tasks.length > 0 && totalTaskHours > 0
            ? totalTaskHours
            : annualHours;

        const result = await calculateManualPlanning(
          effectiveAnnualHours,
          year,
          tasks
        );

        if (!isMounted) {
          return;
        }

        if (result) {
          setCalculationResult(result);

          if (onCalculationResultChange) {
            onCalculationResultChange(result);
          }

          return;
        }

        /*
         * -----------------------------------------------------
         * LOCAL FALLBACK CALCULATION
         * -----------------------------------------------------
         */

        const isLeapYear =
          (year % 4 === 0 && year % 100 !== 0) ||
          year % 400 === 0;

        const totalDaysInYear = isLeapYear ? 366 : 365;

        const dailyAvailableHours =
          effectiveAnnualHours / totalDaysInYear;

        const monthNames = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];

        const daysPerMonth = [
          31,
          isLeapYear ? 29 : 28,
          31,
          30,
          31,
          30,
          31,
          31,
          30,
          31,
          30,
          31,
        ];

        const monthlyCalculations = monthNames.map(
          (monthName, index) => {
            const daysInMonth = daysPerMonth[index];

            let monthlyAvailableHours = 0;

            const taskBreakdown = tasks.map((task) => {
              const taskHours =
                Number(task.hours) || 0;

              const taskDailyHours =
                taskHours / totalDaysInYear;

              const taskMonthlyHours =
                taskDailyHours * daysInMonth;

              monthlyAvailableHours +=
                taskMonthlyHours;

              const share =
                totalTaskHours > 0
                  ? taskHours / totalTaskHours
                  : 1 / (tasks.length || 1);

              return {
                id: task.id,
                name: task.name,
                category: task.category,
                monthly_hours:
                  Math.round(
                    taskMonthlyHours * 100
                  ) / 100,

                daily_hours:
                  Math.round(
                    taskDailyHours * 100
                  ) / 100,

                days_in_month: daysInMonth,

                share_pct:
                  Math.round(
                    share * 10000
                  ) / 100,
              };
            });

            return {
              month: `${monthName} ${year}`,
              month_num: index + 1,
              days_in_month: daysInMonth,

              monthly_available_hours:
                Math.round(
                  monthlyAvailableHours * 100
                ) / 100,

              daily_available_hours:
                Math.round(
                  dailyAvailableHours * 10000
                ) / 10000,

              tasks: taskBreakdown,
            };
          }
        );

        const fallbackResult: ManualCalculationResponse = {
          status: "local_fallback",

          inputs: {
            annual_hours: effectiveAnnualHours,
            year: year,
            is_leap_year: isLeapYear,
            total_days_in_year: totalDaysInYear,
            daily_available_hours:
              Math.round(
                dailyAvailableHours * 10000
              ) / 10000,
            total_tasks_count: tasks.length,
          },

          monthly_calculations:
            monthlyCalculations,
        };

        setCalculationResult(fallbackResult);

        if (onCalculationResultChange) {
          onCalculationResultChange(fallbackResult);
        }
      } catch (error) {
        console.warn(
          "Manual calculation error:",
          error
        );

        if (isMounted) {
          setCalculationResult(null);

          if (onCalculationResultChange) {
            onCalculationResultChange(null);
          }
        }
      } finally {
        if (isMounted) {
          setIsCalculating(false);
        }
      }
    }

    runCalculation();

    return () => {
      isMounted = false;
    };
  }, [
    annualHours,
    year,
    tasks,
    onCalculationResultChange,
  ]);

  /*
   * ---------------------------------------------------------
   * YEAR CHANGE
   * ---------------------------------------------------------
   */

  const handleYearChange = (newYear: number) => {
    setYear(newYear);

    if (onInputsChange) {
      onInputsChange(annualHours, tasks);
    }
  };

  /*
   * ---------------------------------------------------------
   * TASK HOURS CHANGE
   * ---------------------------------------------------------
   */

  const handleTaskHoursChange = (
    id: string,
    value: number
  ) => {
    const updatedTasks = tasks.map((task) =>
      task.id === id
        ? {
            ...task,
            hours: Math.max(0, value),
          }
        : task
    );

    const newTotal = updatedTasks.reduce(
      (sum, task) =>
        sum + (Number(task.hours) || 0),
      0
    );

    setTasks(updatedTasks);
    setAnnualHours(newTotal);

    if (onInputsChange) {
      onInputsChange(
        newTotal,
        updatedTasks
      );
    }
  };

  /*
   * ---------------------------------------------------------
   * SAVE
   * ---------------------------------------------------------
   */

  const handleSave = async () => {
    await handleSaveCurrentPlan();
  };

  /*
   * ---------------------------------------------------------
   * CALCULATED VALUES
   * ---------------------------------------------------------
   */

  const totalAllocatedTaskHours =
    tasks.reduce(
      (sum, task) =>
        sum + (Number(task.hours) || 0),
      0
    );

  const inputsSummary =
    calculationResult?.inputs;

  const dailyAvailableHours =
    inputsSummary?.daily_available_hours ??
    annualHours / 365;

  const daysInYear =
    inputsSummary?.total_days_in_year ??
    365;

  const handleExportCapacityPlanningPdf = async () => {
    const activePlan = plans.find((p) => p.plan_id === activePlanId);
    const planLabel = activePlan?.name || `Capacity Plan ${year}`;
    const planHorizon = activePlan?.horizon || `Aug ${year} - Jul ${year + 1}`;

    const taskAllocationRows = tasks.map((task, idx) => {
      const sharePct =
        annualHours > 0 ? ((task.hours / annualHours) * 100).toFixed(1) : "0.0";
      const taskDaily =
        dailyAvailableHours *
        (task.hours / (totalAllocatedTaskHours || 1));
      return [
        idx + 1,
        task.name,
        task.category,
        `${Number(task.hours || 0).toLocaleString()} hrs`,
        `${sharePct}%`,
        `${taskDaily.toFixed(2)} hrs/day`,
      ];
    });

    const sections: PdfReportSection[] = [
      {
        type: "keyValueGrid",
        title: "Active Capacity Plan Configuration",
        columns: 3,
        items: [
          { label: "Capacity Plan Name", value: planLabel },
          { label: "Plan Horizon", value: planHorizon },
          { label: "Target Planning Year", value: `${year} (${daysInYear} days)` },
        ],
      },
      {
        type: "kpiGrid",
        title: "Plant Capacity Metrics",
        columns: 4,
        items: [
          {
            label: "Annual Plant Hours",
            value: `${annualHours.toLocaleString()} hrs`,
            subtext: `Year ${year}`,
            accentColor: [2, 132, 199],
          },
          {
            label: "Daily Available Capacity",
            value: `${dailyAvailableHours.toFixed(2)} hrs/day`,
            subtext: `${annualHours.toLocaleString()} / ${daysInYear} days`,
            accentColor: [5, 150, 105],
          },
          {
            label: "Total Task Workload",
            value: `${totalAllocatedTaskHours.toLocaleString()} hrs`,
            subtext: `${tasks.length} active departments`,
            accentColor: [37, 99, 235],
          },
          {
            label: "Plan Status",
            value: activePlan?.is_active ? "Active Plan" : "Draft / Preview",
            subtext: activePlan?.plan_id || "Manual Configuration",
            accentColor: [15, 53, 84],
          },
        ],
      },
      {
        type: "table",
        title: "Department Annual Workload Allocation",
        fontSize: 8.2,
        head: [[
          "#",
          "Department / Task",
          "Category",
          "Annual Workload (hrs)",
          "Share (%)",
          "Daily Capacity (hrs/day)",
        ]],
        body: taskAllocationRows,
        foot: [[
          "",
          "TOTAL PLANT WORKLOAD",
          `${tasks.length} Departments`,
          `${totalAllocatedTaskHours.toLocaleString()} hrs`,
          "100.0%",
          `${dailyAvailableHours.toFixed(2)} hrs/day`,
        ]],
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          1: { fontStyle: "bold" },
          3: { halign: "right", fontStyle: "bold" },
          4: { halign: "right" },
          5: { halign: "right" },
        },
      },
    ];

    if (calculationResult && calculationResult.monthly_calculations?.length) {
      const monthlyCalcs = calculationResult.monthly_calculations;
      const calcTasks = monthlyCalcs[0]?.tasks || [];
      const monthlyRows = monthlyCalcs.map((month) => [
        month.month,
        `${month.days_in_month}d`,
        month.monthly_available_hours.toLocaleString(),
        ...calcTasks.map((ct) => {
          const found = month.tasks.find((item) => item.id === ct.id);
          return (found?.monthly_hours ?? 0).toLocaleString();
        }),
      ]);

      const monthlyFoot = [
        "TOTAL ANNUAL",
        `${daysInYear}d`,
        annualHours.toLocaleString(),
        ...calcTasks.map((ct) => {
          const sum = monthlyCalcs.reduce((acc, m) => {
            const found = m.tasks.find((item) => item.id === ct.id);
            return acc + (found?.monthly_hours || 0);
          }, 0);
          return Math.round(sum).toLocaleString();
        }),
      ];

      const mColStyles: Record<number, { halign?: "left" | "center" | "right"; fontStyle?: "normal" | "bold" }> = {
        0: { halign: "left", fontStyle: "bold" },
        1: { halign: "center" },
        2: { halign: "right", fontStyle: "bold" },
      };
      calcTasks.forEach((_, idx) => {
        mColStyles[3 + idx] = { halign: "right" };
      });

      sections.push({
        type: "table",
        title: `Calculated Monthly Task Hours Breakdown (${year})`,
        subtitle: `Formula: Annual Task Hours / ${daysInYear} days x Days in Month`,
        fontSize: 7.8,
        head: [[
          "Month",
          "Days",
          "Monthly Avl (hrs)",
          ...calcTasks.map((t) => `${t.name} (hrs)`),
        ]],
        body: monthlyRows,
        foot: [monthlyFoot],
        columnStyles: mColStyles,
      });
    }

    await exportPdfReport({
      title: "Capacity Planning Report & Monthly Allocation",
      subtitle: "Annual Plant Capacity, Department Workload Distribution & 12-Month Breakdown",
      fileName: `SMS_Capacity_Planning_${year}.pdf`,
      reportId: `CAP-PLAN-${year}`,
      orientation: tasks.length > 5 ? "landscape" : "portrait",
      planningPeriod: `${year} (${planHorizon})`,
      filters: [
        { label: "Active Plan", value: planLabel },
        { label: "Planning Year", value: String(year) },
        { label: "Total Annual Hours", value: `${annualHours.toLocaleString()} hrs` },
      ],
      sections,
    });
  };

  /*
   * ---------------------------------------------------------
   * UI
   * ---------------------------------------------------------
   */

  return (
    <div
      className="glass-panel"
      style={{
        padding: "1.5rem",
        marginBottom: "2rem",
        border:
          "1px solid rgba(0, 210, 255, 0.25)",
      }}
    >
      {/* HEADER */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.5rem",
          paddingBottom: "1rem",
          borderBottom:
            "1px solid var(--border-color)",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.65rem",
            }}
          >
            <Sliders
              size={22}
              color="var(--accent-cyan)"
            />

            <h3
              style={{
                fontSize: "1.2rem",
                fontWeight: 800,
                color: "var(--text-main)",
              }}
            >
              Manual Data Input & Planning
              Calculations
            </h3>

            <span
              style={{
                background:
                  "rgba(0, 210, 255, 0.15)",
                color:
                  "var(--accent-cyan)",
                border:
                  "1px solid rgba(0, 210, 255, 0.3)",
                fontSize: "0.7rem",
                fontWeight: 700,
                padding:
                  "0.2rem 0.6rem",
                borderRadius: "12px",
              }}
            >
              SMS Group Requirements
            </span>
          </div>

          <p
            style={{
              fontSize: "0.8rem",
              color: "var(--text-muted)",
              marginTop: "0.35rem",
            }}
          >
            Configure annual workload hours and planning year. Switch between saved capacity plan versions or save new target scenarios.
          </p>
        </div>

        <DownloadPDFButton
          onExport={handleExportCapacityPlanningPdf}
          label="Download Capacity Plan PDF"
          disabled={isCalculating}
          title="Download complete Capacity Planning configuration and monthly breakdown as PDF"
        />
      </div>

      {/* SAVED CAPACITY PLANS TOOLBAR */}
      <div
        className="glass-panel"
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
          padding: "1rem 1.25rem",
          marginBottom: "1.25rem",
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.04)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          
          {/* Active Plan Info & Selector */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            <div style={{ padding: "0.5rem", background: "rgba(0, 210, 255, 0.15)", borderRadius: "10px", display: "flex", alignItems: "center" }}>
              <Bookmark size={22} color="var(--accent-cyan)" />
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)", letterSpacing: "0.05em" }}>
                  Stored Capacity Plan Version
                </span>
                {plans.find(p => p.plan_id === activePlanId)?.is_active && (
                  <span style={{ background: "rgba(52, 211, 153, 0.2)", color: "#34D399", border: "1px solid rgba(52, 211, 153, 0.4)", fontSize: "0.65rem", fontWeight: 800, padding: "0.15rem 0.5rem", borderRadius: "10px" }}>
                    ACTIVE PLAN
                  </span>
                )}
              </div>

              {/* Plan Switcher Dropdown */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.25rem" }}>
                <select
                  value={activePlanId || ""}
                  onChange={(e) => handleSelectPlan(e.target.value)}
                  style={{
                    background: "#FFFFFF",
                    color: "#0F172A",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    padding: "0.45rem 0.85rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    outline: "none",
                    minWidth: "260px",
                  }}
                >
                  {plans.map((p) => (
                    <option key={p.plan_id} value={p.plan_id}>
                      {p.name} ({p.year}) — {p.total_hours ? p.total_hours.toLocaleString() : '0'} hrs
                    </option>
                  ))}
                </select>

                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Horizon: <strong style={{ color: "#0F172A" }}>{plans.find(p => p.plan_id === activePlanId)?.horizon || `Aug ${year} - Jul ${year+1}`}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button
              onClick={() => setShowNewPlanModal(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                background: "rgba(0, 210, 255, 0.15)",
                color: "var(--accent-cyan)",
                border: "1px solid rgba(0, 210, 255, 0.4)",
                padding: "0.5rem 0.95rem",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "0.825rem",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              <Plus size={16} />
              Create New Plan
            </button>

            <button
              onClick={handleSaveCurrentPlan}
              disabled={saveStatus === "saving"}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                background: saveStatus === "saved"
                  ? "var(--accent-emerald)"
                  : "linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))",
                color: "#ffffff",
                border: "none",
                padding: "0.5rem 1.1rem",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "0.825rem",
                cursor: "pointer",
                boxShadow: "0 0 15px rgba(0, 210, 255, 0.3)",
              }}
            >
              {saveStatus === "saved" ? <CheckCircle size={16} /> : <Save size={16} />}
              {saveStatus === "saved" ? "Plan Saved!" : saveStatus === "saving" ? "Saving..." : "Save Active Plan"}
            </button>

            {plans.length > 1 && (
              <button
                onClick={(e) => activePlanId && handleDeletePlan(activePlanId, e)}
                title="Delete current plan"
                style={{
                  background: "rgba(239, 68, 68, 0.15)",
                  color: "#EF4444",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  padding: "0.5rem",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Modal / Inline input for creating a new capacity plan version */}
        {showNewPlanModal && (
          <div
            style={{
              marginTop: "1rem",
              paddingTop: "1rem",
              borderTop: "1px dashed rgba(255, 255, 255, 0.15)",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <input
              type="text"
              placeholder="Enter plan title (e.g. Capacity Plan 2027 or 2026 Scenario B)"
              value={newPlanNameInput}
              onChange={(e) => setNewPlanNameInput(e.target.value)}
              style={{
                flex: 1,
                background: "#0F172A",
                color: "#FFFFFF",
                border: "1px solid var(--accent-cyan)",
                borderRadius: "8px",
                padding: "0.55rem 0.85rem",
                fontSize: "0.85rem",
                outline: "none",
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateNewPlan()}
            />

            <button
              onClick={handleCreateNewPlan}
              style={{
                background: "var(--accent-emerald)",
                color: "#FFF",
                border: "none",
                padding: "0.55rem 1.1rem",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "0.825rem",
                cursor: "pointer",
              }}
            >
              Save & Activate Plan
            </button>

            <button
              onClick={() => setShowNewPlanModal(false)}
              style={{
                background: "transparent",
                color: "var(--text-muted)",
                border: "1px solid var(--border-color)",
                padding: "0.55rem 0.85rem",
                borderRadius: "8px",
                fontSize: "0.825rem",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* INPUT AREA */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "1fr 2fr",
          gap: "1.5rem",
          marginBottom: "1rem",
        }}
      >
        {/* ANNUAL HOURS */}

        <div
          className="glass-panel"
          style={{
            padding: "1.25rem",
            background:
              "#ffffff",
            border:
              "1px solid #cbd5e1",
            display: "flex",
            flexDirection: "column",
            justifyContent:
              "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "1rem",
              }}
            >
              <div
                style={{
                  padding: "0.4rem",
                  background:
                    "rgba(0, 210, 255, 0.1)",
                  borderRadius: "8px",
                }}
              >
                <Clock
                  size={20}
                  color="var(--accent-cyan)"
                />
              </div>

              <div>
                <h4
                  style={{
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                >
                  1. Annual Hours Output
                </h4>

                <span
                  style={{
                    fontSize: "0.725rem",
                    color:
                      "var(--text-muted)",
                  }}
                >
                  Total Plant Capacity
                </span>
              </div>
            </div>

            <label
              style={{
                display: "block",
                fontSize: "0.775rem",
                fontWeight: 600,
                color:
                  "var(--text-muted)",
                marginBottom: "0.5rem",
              }}
            >
              TOTAL AVAILABLE ANNUAL
              HOURS
            </label>

            <div
              style={{
                background:
                  "#f8fafc",
                border:
                  "1px solid #cbd5e1",
                borderRadius: "8px",
                padding:
                  "0.85rem 1rem",
                display: "flex",
                alignItems: "center",
                justifyContent:
                  "space-between",
              }}
            >
              <span
                style={{
                  fontSize: "1.6rem",
                  fontWeight: 800,
                  color:
                    "var(--accent-cyan)",
                }}
              >
                {annualHours.toLocaleString()}
              </span>

              <span
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color:
                    "var(--text-muted)",
                }}
              >
                HRS / YEAR
              </span>
            </div>

            {/* YEAR */}

            <div
              style={{
                marginTop: "1.25rem",
              }}
            >
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color:
                    "var(--text-muted)",
                  marginBottom:
                    "0.35rem",
                }}
              >
                TARGET PLANNING YEAR
              </label>

              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                }}
              >
                {[2026, 2027, 2028].map(
                  (planningYear) => {
                    const leap =
                      (planningYear %
                        4 ===
                        0 &&
                        planningYear %
                          100 !==
                          0) ||
                      planningYear %
                        400 ===
                        0;

                    return (
                      <button
                        key={
                          planningYear
                        }
                        onClick={() =>
                          handleYearChange(
                            planningYear
                          )
                        }
                        style={{
                          flex: 1,
                          background:
                            year ===
                            planningYear
                              ? "rgba(0, 210, 255, 0.2)"
                              : "rgba(255, 255, 255, 0.04)",
                          border: `1px solid ${
                            year ===
                            planningYear
                              ? "var(--accent-cyan)"
                              : "var(--border-color)"
                          }`,
                          color:
                            year ===
                            planningYear
                              ? "var(--accent-cyan)"
                              : "var(--text-muted)",
                          padding:
                            "0.4rem 0.25rem",
                          borderRadius:
                            "6px",
                          fontSize:
                            "0.75rem",
                          fontWeight: 700,
                          cursor:
                            "pointer",
                        }}
                      >
                        {planningYear}{" "}
                        {leap
                          ? "(366d)"
                          : "(365d)"}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          {/* DAILY CAPACITY */}

          <div
            style={{
              background:
                "rgba(0, 210, 255, 0.06)",
              padding: "0.85rem",
              borderRadius: "8px",
              border:
                "1px solid rgba(0, 210, 255, 0.2)",
              marginTop: "1.25rem",
            }}
          >
            <div
              style={{
                fontSize: "0.7rem",
                color:
                  "var(--text-muted)",
                fontWeight: 600,
                marginBottom:
                  "0.3rem",
              }}
            >
              CALCULATED 1-DAY
              AVAILABLE CAPACITY
            </div>

            <div
              style={{
                fontSize: "1.3rem",
                fontWeight: 800,
                color:
                  "var(--accent-cyan)",
              }}
            >
              {dailyAvailableHours.toFixed(
                2
              )}

              <span
                style={{
                  fontSize: "0.8rem",
                  color:
                    "var(--text-muted)",
                }}
              >
                {" "}
                hrs / day
              </span>
            </div>

            <div
              style={{
                fontSize: "0.675rem",
                color:
                  "var(--text-dim)",
                marginTop: "0.25rem",
              }}
            >
              Formula:{" "}
              {annualHours.toLocaleString()}{" "}
              annual hrs ÷{" "}
              {daysInYear} days
            </div>
          </div>
        </div>

        {/* TASK INPUT */}

        <div
          className="glass-panel"
          style={{
            padding: "1.25rem",
            background:
              "#ffffff",
            border:
              "1px solid #cbd5e1",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginBottom: "1rem",
            }}
          >
            <div
              style={{
                padding: "0.4rem",
                background:
                  "rgba(58, 123, 213, 0.15)",
                borderRadius: "8px",
              }}
            >
              <Layers
                size={20}
                color="var(--accent-blue)"
              />
            </div>

            <div>
              <h4
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: "#0f172a",
                }}
              >
                2. Tasks Input Component
              </h4>

              <span
                style={{
                  fontSize: "0.725rem",
                  color:
                    "var(--text-muted)",
                }}
              >
                Target Annual Workload
                Hours
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection:
                "column",
              gap: "0.65rem",
            }}
          >
            {tasks.map(
              (task, index) => {
                const taskSharePct =
                  annualHours > 0
                    ? (
                        (task.hours /
                          annualHours) *
                        100
                      ).toFixed(1)
                    : "0";

                const taskDailyHours =
                  dailyAvailableHours *
                  (task.hours /
                    (totalAllocatedTaskHours ||
                      1));

                return (
                  <div
                    key={task.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "1.5fr 1fr 130px",
                      alignItems:
                        "center",
                      gap: "0.75rem",
                      background:
                        "#f8fafc",
                      border:
                        "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding:
                        "0.65rem 0.85rem",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize:
                            "0.875rem",
                          fontWeight: 700,
                          color:
                            "#0f172a",
                        }}
                      >
                        {task.name}
                      </div>

                      <span
                        style={{
                          fontSize:
                            "0.675rem",
                          color:
                            "var(--text-dim)",
                        }}
                      >
                        Task #
                        {index + 1} —{" "}
                        {task.category}
                      </span>
                    </div>

                    <div
                      style={{
                        textAlign:
                          "right",
                      }}
                    >
                      <span
                        style={{
                          fontSize:
                            "0.75rem",
                          fontWeight: 700,
                          color:
                            "var(--accent-cyan)",
                        }}
                      >
                        {taskSharePct}%
                        Share
                      </span>

                      <span
                        style={{
                          display:
                            "block",
                          fontSize:
                            "0.65rem",
                          color:
                            "var(--text-dim)",
                        }}
                      >
                        ~
                        {taskDailyHours.toFixed(
                          1
                        )}{" "}
                        hrs/day
                      </span>
                    </div>

                    <div
                      style={{
                        position:
                          "relative",
                      }}
                    >
                      <input
                        type="number"
                        value={
                          task.hours
                        }
                        onChange={(
                          event
                        ) =>
                          handleTaskHoursChange(
                            task.id,
                            Number(
                              event
                                .target
                                .value
                            )
                          )
                        }
                        min={0}
                        step={500}
                        style={{
                          width:
                            "100%",
                          background:
                            "#ffffff",
                          border:
                            "1px solid #cbd5e1",
                          borderRadius:
                            "6px",
                          padding:
                            "0.4rem 2.2rem 0.4rem 0.5rem",
                          fontSize:
                            "0.875rem",
                          fontWeight: 700,
                          color:
                            "var(--accent-cyan)",
                          textAlign:
                            "right",
                          outline:
                            "none",
                        }}
                      />

                      <span
                        style={{
                          position:
                            "absolute",
                          right:
                            "0.4rem",
                          top: "50%",
                          transform:
                            "translateY(-50%)",
                          fontSize:
                            "0.65rem",
                          fontWeight: 800,
                          color:
                            "var(--text-dim)",
                        }}
                      >
                        HRS
                      </span>
                    </div>
                  </div>
                );
              }
            )}
          </div>

          <div
            style={{
              marginTop: "0.85rem",
              paddingTop: "0.65rem",
              borderTop:
                "1px solid var(--border-color)",
              display: "flex",
              justifyContent:
                "space-between",
              alignItems:
                "center",
            }}
          >
            <span
              style={{
                color:
                  "var(--text-muted)",
                fontWeight: 600,
                fontSize: "0.8rem",
              }}
            >
              Total Target Task
              Workload:
            </span>

            <span
              style={{
                fontSize: "1rem",
                fontWeight: 800,
                color:
                  "var(--accent-emerald)",
              }}
            >
              {totalAllocatedTaskHours.toLocaleString()}{" "}
              hrs
            </span>
          </div>
        </div>
      </div>

      {/* CALCULATION STATUS */}

      <div
        style={{
          display: "flex",
          justifyContent:
            "flex-end",
          alignItems: "center",
          gap: "0.5rem",
          fontSize: "0.75rem",
          color:
            "var(--text-muted)",
        }}
      >
        {isCalculating && (
          <>
            <span className="spinner-sm" />
            Updating planning
            calculations...
          </>
        )}

        {!isCalculating &&
          calculationResult && (
            <span
              style={{
                color:
                  "var(--accent-emerald)",
              }}
            >
              ✓ Planning calculations
              updated
            </span>
          )}
      </div>

      {/* MONTHLY TASK BREAKDOWN (TABLE 3) */}
      <div style={{ marginTop: "1.5rem" }}>
        <MonthlyTaskBreakdown calculationResult={calculationResult} />
      </div>
    </div>
  );
};

export default ManualInputPanel;