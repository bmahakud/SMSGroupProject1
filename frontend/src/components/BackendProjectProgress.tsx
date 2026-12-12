'use client';

import React, { useState, useEffect } from 'react';
import {
  Server,
  Layers,
  CheckCircle2,
  Calendar,
  Wrench,
  RefreshCw,
  Clock,
  MapPin,
  Building,
  User,
  Hash,
  Scale,
} from 'lucide-react';
import { fetchBackendProjects, ProjectTaskMonthlyDistribution } from '../lib/api';
import { DownloadPDFButton } from './common/DownloadPDFButton';
import { exportPdfReport } from '../utils/pdfExport';

export const BackendProjectProgress: React.FC = () => {
  const [projects, setProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);

  const loadProjects = async () => {
    setLoadingProjects(true);
    let combinedProjects: any[] = [];

    // 1. Fetch backend projects from Django REST API
    try {
      const apiProjects = await fetchBackendProjects();
      if (apiProjects && apiProjects.length > 0) {
        combinedProjects = [...apiProjects];
      }
    } catch (e) {
      console.warn('Backend fetch warning:', e);
    }

    // 2. Read local storage projects created in Project Planning View
    try {
      const savedLocal = localStorage.getItem('sms_project_planning');
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal);
        parsed.forEach((lp: any) => {
          const exists = combinedProjects.some(
            (bp) => bp.project_number === lp.projectNumber || bp.projectNumber === lp.projectNumber
          );
          if (!exists) {
            combinedProjects.push(lp);
          }
        });
      }
    } catch (e) {
      console.error('Local projects read error:', e);
    }

    setProjects(combinedProjects);
    setLoadingProjects(false);
  };

  useEffect(() => {
    loadProjects();
  }, []);

  // Helper to calculate Welding 15% distribution if not already computed on project object
  const getWeldingDistribution = (allocatedHours: number, durationMonths: number, startDateStr?: string): ProjectTaskMonthlyDistribution[] => {
    if (!allocatedHours || allocatedHours <= 0) return [];
    const duration = durationMonths && durationMonths > 0 ? durationMonths : 3;

    const startDt = startDateStr ? new Date(startDateStr) : new Date(2026, 7, 1);
    const monthsList: ProjectTaskMonthlyDistribution[] = [];

    if (duration === 1) {
      const label = startDt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      monthsList.push({
        month_index: 1,
        month_label: label,
        hours: allocatedHours,
        percentage: 100.0,
      });
      return monthsList;
    }

    const month1Hours = Math.round(allocatedHours * 0.15 * 100) / 100;
    const remainingHours = allocatedHours - month1Hours;
    const remainingMonthsCount = duration - 1;
    const baseRemaining = Math.round((remainingHours / remainingMonthsCount) * 100) / 100;

    let accumulated = month1Hours;

    for (let i = 0; i < duration; i++) {
      const curDate = new Date(startDt.getFullYear(), startDt.getMonth() + i, 1);
      const label = curDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      if (i === 0) {
        monthsList.push({
          month_index: 1,
          month_label: label,
          hours: month1Hours,
          percentage: 15.0,
        });
      } else {
        let mHours = baseRemaining;
        if (i === duration - 1) {
          mHours = Math.round((allocatedHours - accumulated) * 100) / 100;
        }
        accumulated += mHours;
        const pct = Math.round((mHours / allocatedHours) * 1000) / 10;
        monthsList.push({
          month_index: i + 1,
          month_label: label,
          hours: mHours,
          percentage: pct,
        });
      }
    }
    return monthsList;
  };

  const handleExportProjectProgressPdf = async () => {
    let totalHoursAll = 0;
    let totalTasksCount = 0;

    const projectSummaryRows = projects.map((proj, pIdx) => {
      const customerName = proj.customer_name || proj.customerName || proj.project_name || proj.projectName || `Customer #${pIdx + 1}`;
      const wbsNo = proj.wbs_no || proj.wbsNo || proj.project_number || proj.projectNumber || `WBS-2026-00${pIdx + 1}`;
      const projectCode = proj.project_code || proj.projectCode || wbsNo;
      const location = proj.location || 'N/A';
      const eqName = proj.equipment_name || proj.equipmentName || 'N/A';
      const eqWeight = proj.equipment_weight || proj.equipmentWeight;
      const fabWeight = proj.fabrication_weight || proj.fabricationWeight;
      const manager = proj.project_manager || proj.projectManager || 'N/A';
      const zeroDate = proj.zero_date || proj.startDate || 'N/A';
      const cdd = proj.cdd || proj.endDate || 'N/A';
      const edd = proj.edd || proj.edd_date || '—';
      const totalHours = Number(proj.total_planned_hours || proj.plannedHours || 0);
      totalHoursAll += totalHours;

      return [
        pIdx + 1,
        wbsNo,
        projectCode,
        customerName,
        location,
        eqName,
        eqWeight && eqWeight !== 'N/A' ? `${Number(eqWeight).toLocaleString()} kg` : 'N/A',
        fabWeight ? `${Number(fabWeight).toLocaleString()} kg` : '—',
        manager,
        zeroDate,
        cdd,
        edd,
        `${totalHours.toLocaleString()} hrs`,
      ];
    });

    const taskMonthlyRows: Array<Array<string | number>> = [];
    projects.forEach((proj, pIdx) => {
      const customerName = proj.customer_name || proj.customerName || proj.project_name || proj.projectName || `Customer #${pIdx + 1}`;
      const wbsNo = proj.wbs_no || proj.wbsNo || proj.project_number || proj.projectNumber || `WBS-2026-00${pIdx + 1}`;
      const zeroDate = proj.zero_date || proj.startDate || 'N/A';
      const totalHours = Number(proj.total_planned_hours || proj.plannedHours || 0);

      let tasksList: any[] = [];
      if (proj.tasks && proj.tasks.length > 0) {
        tasksList = proj.tasks;
      } else if (proj.task) {
        tasksList = [{
          task_name: proj.task,
          allocated_hours: totalHours,
          duration_months: 3,
          location: proj.location || '',
        }];
      }

      tasksList.forEach((taskItem) => {
        totalTasksCount += 1;
        const tName = taskItem.task_name || taskItem.name || taskItem.task || 'Welding';
        const tHours = Number(taskItem.allocated_hours || taskItem.hours || totalHours);
        const tDuration = Number(taskItem.duration_months || taskItem.duration || 3);
        const tLoc = taskItem.location || proj.location || '—';

        const distributions: ProjectTaskMonthlyDistribution[] =
          taskItem.monthly_distributions && taskItem.monthly_distributions.length > 0
            ? taskItem.monthly_distributions
            : getWeldingDistribution(tHours, tDuration, zeroDate);

        distributions.forEach((m) => {
          const ruleLabel = Math.abs(m.percentage - 15.0) < 0.1 ? '15% Ramp-up' : 'Equal Split';
          taskMonthlyRows.push([
            `${customerName} (${wbsNo})`,
            tName,
            tLoc,
            `${tHours.toLocaleString()} hrs`,
            `${tDuration} mo`,
            `Month ${m.month_index} (${m.month_label})`,
            `${m.hours.toLocaleString()} hrs`,
            `${m.percentage}% (${ruleLabel})`,
          ]);
        });
      });
    });

    await exportPdfReport({
      title: 'Project Planning & Monthly Task Breakdown Summary',
      subtitle: 'Detailed record of all planned projects and calculated task-based monthly capacity distributions.',
      fileName: 'SMS_Summary_Project_Task_Breakdown.pdf',
      reportId: 'SUM-PRJ-TASKS',
      orientation: 'landscape',
      planningPeriod: 'All Active Project Horizons',
      filters: [
        { label: 'Total Projects', value: String(projects.length) },
        { label: 'Total Tasks', value: String(totalTasksCount) },
        { label: 'Distribution Rows', value: String(taskMonthlyRows.length) },
      ],
      sections: [
        {
          type: 'kpiGrid',
          title: 'Project Task Breakdown Overview',
          columns: 3,
          items: [
            {
              label: 'Planned Projects',
              value: `${projects.length}`,
              subtext: 'Merged backend & saved projects',
              accentColor: [2, 132, 199],
            },
            {
              label: 'Total Tasks Tracked',
              value: `${totalTasksCount}`,
              subtext: 'Across all projects',
              accentColor: [37, 99, 235],
            },
            {
              label: 'Total Planned Hours',
              value: `${totalHoursAll.toLocaleString()} hrs`,
              subtext: 'Cumulative project workload',
              accentColor: [5, 150, 105],
            },
          ],
        },
        {
          type: 'table',
          title: `Planned Projects Overview (${projects.length})`,
          fontSize: 6.8,
          cellPadding: 1.5,
          head: [[
            'S.No.',
            'WBS No.',
            'Project Code',
            'Customer',
            'Location',
            'Equipment',
            'Eq. Weight',
            'Fab. Weight',
            'Manager',
            'Zero Date',
            'CDD',
            'EDD',
            'Total Hrs',
          ]],
          body: projectSummaryRows,
          foot: [[
            '',
            `TOTAL (${projects.length})`,
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            `${totalHoursAll.toLocaleString()} hrs`,
          ]],
          columnStyles: {
            0: { halign: 'center', cellWidth: 10 },
            11: { halign: 'center' },
            12: { halign: 'right', fontStyle: 'bold' },
          },
        },
        {
          type: 'table',
          title: 'Calculated Monthly Task Hours Distribution',
          subtitle: 'Task-level monthly ramp-up schedule per project.',
          fontSize: 7.4,
          head: [[
            'Project (WBS)',
            'Task',
            'Location',
            'Allocated Hrs',
            'Duration',
            'Month',
            'Monthly Hrs',
            'Share & Rule',
          ]],
          body: taskMonthlyRows,
          columnStyles: {
            0: { fontStyle: 'bold' },
            3: { halign: 'right' },
            4: { halign: 'center' },
            6: { halign: 'right', fontStyle: 'bold' },
            7: { halign: 'right' },
          },
        },
      ],
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* HEADER BANNER */}
      <div
        className="glass-panel"
        style={{
          padding: '1.25rem 1.5rem',
          background: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #cbd5e1',
          boxShadow: '0 4px 15px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <div style={{ padding: '0.65rem', background: 'rgba(0, 210, 255, 0.15)', borderRadius: '10px' }}>
              <Layers size={24} color="var(--accent-cyan)" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.15rem', fontWeight: 800 }}>
                  Project Planning Breakdown & Task Progress Summary
                </h3>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.2rem 0.6rem',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: '20px',
                    color: '#059669',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  <CheckCircle2 size={12} /> Read-Only Progress Display
                </span>
              </div>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                Calculated monthly capacity progress for all created projects, adhering strictly to task-based ramp-up rules (e.g. Welding: 15% Month 1, equal split remaining).
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              onClick={loadProjects}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 1rem',
                background: '#e0f2fe',
                border: '1px solid #0284c7',
                borderRadius: '8px',
                color: '#0284c7',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} className={loadingProjects ? 'animate-spin' : ''} /> Refresh Summary
            </button>

            <DownloadPDFButton
              onExport={handleExportProjectProgressPdf}
              label="Download PDF"
              disabled={projects.length === 0 || loadingProjects}
              title="Download Project Planning Breakdown & Task Progress Summary as PDF"
            />
          </div>
        </div>
      </div>

      {/* SAVED PROJECTS & CALCULATED MONTHLY BREAKDOWN DISPLAY */}
      <div
        className="glass-panel"
        style={{
          padding: '1.5rem',
          background: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #cbd5e1',
          boxShadow: '0 4px 15px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.05rem', fontWeight: 800 }}>
            Planned Projects & Calculated Monthly Task Hours ({projects.length})
          </h3>
        </div>

        {projects.length === 0 ? (
          <div
            style={{
              padding: '3rem 2rem',
              textAlign: 'center',
              background: '#f8fafc',
              borderRadius: '10px',
              border: '1px dashed #cbd5e1',
            }}
          >
            <Layers size={32} color="var(--accent-cyan)" style={{ marginBottom: '0.75rem', opacity: 0.8 }} />
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>No Projects Created Yet</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
              Add a new project in the <strong>Project Planning</strong> section to view its detailed monthly capacity breakdown here.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {projects.map((proj, pIdx) => {
              const customerName = proj.customer_name || proj.customerName || proj.project_name || proj.projectName || `Customer #${pIdx + 1}`;
              const wbsNo = proj.wbs_no || proj.wbsNo || proj.project_number || proj.projectNumber || `WBS-2026-00${pIdx + 1}`;
              const projectCode = proj.project_code || proj.projectCode || wbsNo;
              const location = proj.location || 'N/A';
              const eqName = proj.equipment_name || proj.equipmentName || 'N/A';
              const eqWeight = proj.equipment_weight || proj.equipmentWeight || 'N/A';
              const fabWeight = proj.fabrication_weight || proj.fabricationWeight;
              const manager = proj.project_manager || proj.projectManager || 'N/A';
              const zeroDate = proj.zero_date || proj.startDate || 'N/A';
              const cdd = proj.cdd || proj.endDate || 'N/A';
              const edd = proj.edd || proj.edd_date;
              const totalHours = Number(proj.total_planned_hours || proj.plannedHours || 0);

              // Extract tasks
              let tasksList: any[] = [];
              if (proj.tasks && proj.tasks.length > 0) {
                tasksList = proj.tasks;
              } else if (proj.task) {
                tasksList = [{
                  task_name: proj.task,
                  task_code: strCode(proj.task),
                  allocated_hours: totalHours,
                  duration_months: 3,
                  location: proj.location || '',
                  smi: proj.smi || '',
                  labour_supply: proj.labourSupply || proj.labour_supply || '',
                  job_contractor: proj.jobContractor || proj.job_contractor || '',
                }];
              }

              return (
                <div
                  key={proj.id || wbsNo + pIdx}
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem 1.5rem',
                    border: '1px solid #cbd5e1',
                    boxShadow: '0 4px 15px rgba(0, 0, 0, 0.04)',
                  }}
                >
                  {/* PROJECT HEADER INFORMATION (READ ONLY) */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '1rem',
                      paddingBottom: '1rem',
                      borderBottom: '1px solid #e2e8f0',
                      marginBottom: '1rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '0.25rem 0.6rem',
                            background: 'rgba(2, 132, 199, 0.1)',
                            color: '#0284c7',
                            borderRadius: '6px',
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            fontFamily: 'monospace',
                            border: '1px solid rgba(2, 132, 199, 0.25)',
                          }}
                        >
                          WBS: {wbsNo}
                        </span>
                        {(proj.so_no || proj.soNo) && (
                          <span
                            style={{
                              padding: '0.25rem 0.6rem',
                              background: 'rgba(245, 158, 11, 0.12)',
                              color: '#d97706',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              fontFamily: 'monospace',
                              border: '1px solid rgba(245, 158, 11, 0.3)',
                            }}
                          >
                            SO: {proj.so_no || proj.soNo}
                          </span>
                        )}
                        {projectCode && projectCode !== wbsNo && (
                          <span
                            style={{
                              padding: '0.25rem 0.6rem',
                              background: 'rgba(168, 85, 247, 0.15)',
                              color: '#9333ea',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              fontFamily: 'monospace',
                              border: '1px solid rgba(168, 85, 247, 0.3)',
                            }}
                          >
                            Code: {projectCode}
                          </span>
                        )}
                        <h4 style={{ margin: 0, color: '#0f172a', fontSize: '1.1rem', fontWeight: 800 }}>
                          Customer: {customerName}
                        </h4>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '1.2rem',
                          marginTop: '0.6rem',
                          fontSize: '0.8rem',
                          color: '#334155',
                          fontWeight: 500,
                        }}
                      >
                        <span>Location: <strong style={{ color: '#0284c7' }}>{location}</strong></span>
                        <span>Equipment: <strong style={{ color: '#0f172a' }}>{eqName}</strong></span>
                        <span>Eq Weight: <strong style={{ color: '#0f172a' }}>{eqWeight !== 'N/A' ? `${Number(eqWeight).toLocaleString()} kg` : 'N/A'}</strong></span>
                        {fabWeight && <span>Fab Weight: <strong style={{ color: '#0f172a' }}>{Number(fabWeight).toLocaleString()} kg</strong></span>}
                        {proj.qty && <span>Qty: <strong style={{ color: '#0f172a' }}>{proj.qty}</strong></span>}
                        <span>Manager: <strong style={{ color: '#0f172a' }}>{manager}</strong></span>
                        <span>Zero Date: <strong style={{ color: '#059669' }}>{zeroDate}</strong></span>
                        <span>CDD: <strong style={{ color: '#0284c7' }}>{cdd}</strong></span>
                        {edd && <span>EDD: <strong style={{ color: '#9333ea' }}>{edd}</strong></span>}
                      </div>
                    </div>


                    <div
                      style={{
                        padding: '0.6rem 1rem',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        textAlign: 'right',
                      }}
                    >
                      <div style={{ fontSize: '0.65rem', color: '#475569', textTransform: 'uppercase', fontWeight: 700 }}>
                        Total Planned Hours
                      </div>
                      <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0284c7', marginTop: '0.1rem' }}>
                        {totalHours.toLocaleString()} hrs
                      </div>
                    </div>
                  </div>

                  {/* TASKS BREAKDOWN SECTION (READ ONLY) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {tasksList.map((taskItem, tIdx) => {
                      const tName = taskItem.task_name || taskItem.name || taskItem.task || 'Welding';
                      const tCode = taskItem.task_code || strCode(tName);
                      const tHours = Number(taskItem.allocated_hours || taskItem.hours || totalHours);
                      const tDuration = Number(taskItem.duration_months || taskItem.duration || 3);
                      const location = taskItem.location || '';
                      const smi = taskItem.smi || '';
                      const labourSupply = taskItem.labour_supply || taskItem.labourSupply || '';
                      const jobContractor = taskItem.job_contractor || taskItem.jobContractor || '';

                      // Get distributions
                      let distributions: ProjectTaskMonthlyDistribution[] = [];
                      if (taskItem.monthly_distributions && taskItem.monthly_distributions.length > 0) {
                        distributions = taskItem.monthly_distributions;
                      } else {
                        distributions = getWeldingDistribution(tHours, tDuration, zeroDate);
                      }

                      return (
                        <div
                          key={tIdx}
                          style={{
                            background: '#f8fafc',
                            borderRadius: '10px',
                            padding: '1rem 1.25rem',
                            border: '1px solid #cbd5e1',
                          }}
                        >
                          {/* TASK SUB HEADER */}
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '0.75rem',
                              marginBottom: '0.85rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                              <Wrench size={18} color="#0284c7" />
                              <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem' }}>
                                Task: {tName}
                              </span>

                              {location && (
                                <span style={{ padding: '0.15rem 0.5rem', background: '#e0f2fe', color: '#0284c7', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                                  Location: {location}
                                </span>
                              )}
                            </div>

                            <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
                              Allocated: <strong style={{ color: '#0284c7' }}>{tHours.toLocaleString()} hrs</strong> ({tDuration} Months Duration)
                            </div>
                          </div>

                          {/* MONTHLY BREAKDOWN CARDS */}
                          <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(140px, 1fr))`, gap: '0.75rem' }}>
                            {distributions.map((m) => (
                              <div
                                key={m.month_index}
                                style={{
                                  padding: '0.7rem 0.8rem',
                                  background: m.month_index === 1 ? '#e0f2fe' : '#ffffff',
                                  border: m.month_index === 1 ? '1px solid #0284c7' : '1px solid #cbd5e1',
                                  borderRadius: '8px',
                                  textAlign: 'center',
                                }}
                              >
                                <div style={{ fontSize: '0.68rem', color: '#475569', textTransform: 'uppercase', fontWeight: 700 }}>
                                  Month {m.month_index} ({m.month_label})
                                </div>

                                <div
                                  style={{
                                    fontSize: '1.15rem',
                                    fontWeight: 800,
                                    color: m.month_index === 1 ? '#0284c7' : '#0f172a',
                                    marginTop: '0.2rem',
                                  }}
                                >
                                  {m.hours.toLocaleString()} hrs
                                </div>

                                <div
                                  style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    color: Math.abs(m.percentage - 15.0) < 0.1 ? '#0284c7' : '#059669',
                                    marginTop: '0.15rem',
                                  }}
                                >
                                  {m.percentage}% {Math.abs(m.percentage - 15.0) < 0.1 ? '(15% Ramp-up)' : '(Equal Split)'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

function strCode(val: any): string {
  return String(val || '').toLowerCase().replace(/\s+/g, '_');
}
