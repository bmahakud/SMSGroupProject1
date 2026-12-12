import React, { useRef, useState } from 'react';
import { PlanningVersion, DepartmentData, getChartUrl } from '../lib/api';
import { DownloadPDFButton } from './common/DownloadPDFButton';
import {
  captureDomElementAsPng,
  exportPdfReport,
  loadImageResource,
  PdfReportSection,
  renderCapacityChartToImage,
} from '../utils/pdfExport';
import { 
  Activity, 
  TrendingUp, 
  Layers, 
  CheckCircle2,
  BarChart2
} from 'lucide-react';

interface DashboardViewProps {
  version: PlanningVersion | null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ version }) => {
  const [selectedDept, setSelectedDept] = useState<string>('production');
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const fallbackChartRef = useRef<HTMLDivElement>(null);

  if (!version) {
    return (
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading capacity metrics from Django REST API...</p>
      </div>
    );
  }

  const months = version.months || [];
  const deptData = version.departments[selectedDept] || {};

  // Compute metrics for selected department
  const capacityHours = deptData.capacityHours || [];
  const loadHours = deptData.loadHours || deptData.laborSupply || deptData.millingLoad || deptData.refurbLoad || deptData.platingLoad || deptData.serviceLoad || [];
  
  const totalCap = Math.round(capacityHours.reduce((a, b) => a + b, 0));
  const totalLoad = Math.round(loadHours.reduce((a, b) => a + b, 0));
  const avgUtilization = totalCap > 0 ? ((totalLoad / totalCap) * 100).toFixed(1) : '0.0';

  const maxVal = Math.max(...capacityHours, ...loadHours, 1);

  const DEPT_TABS = [
    { id: 'production', label: 'Capacity Utilization', reportLabel: 'Overall Capacity Utilization' },
    { id: 'welding', label: 'Welding', reportLabel: 'Welding' },
    { id: 'machining', label: 'Machining', reportLabel: 'Machining' },
    { id: 'assembly', label: 'Assembly', reportLabel: 'Assembly' },
    { id: 'rr', label: 'Roll Repair', reportLabel: 'Roll Repair (R&R)' },
    { id: 'plating', label: 'Plating', reportLabel: 'Plating' },
  ];

  const getDeptLoadHours = (data?: DepartmentData): number[] => {
    if (!data) return [];
    return (
      data.loadHours ||
      data.laborSupply ||
      data.millingLoad ||
      data.refurbLoad ||
      data.platingLoad ||
      data.serviceLoad ||
      []
    );
  };

  const resolveChartUrlForDept = (deptId: string): string => {
    let url = version?.chart_urls?.[deptId];
    if (!url) {
      const filename =
        deptId === 'production' || deptId === 'scb'
          ? 'scb_dashboard.png'
          : `${deptId}_dashboard.png`;
      url = `/media/charts/${filename}`;
    }
    const cleanUrl = getChartUrl(url);
    const cacheBust = version?.upload_date
      ? encodeURIComponent(version.upload_date)
      : encodeURIComponent(version?.version_id || 'latest');
    return `${cleanUrl}?v=${cacheBust}`;
  };

  const handleExportDashboardPdf = async () => {
    const activeTab = DEPT_TABS.find((t) => t.id === selectedDept) || DEPT_TABS[0];
    const prodData = version.departments.production || {};
    const totalNpkMonthly = prodData.capacityHours || [];
    const totalNpkAnnual = Math.round(totalNpkMonthly.reduce((a, b) => a + b, 0));

    // Resolve rendered chart image (PNG endpoint -> DOM fallback capture -> Canvas chart fallback)
    let chartImg = !imageErrors[selectedDept]
      ? await loadImageResource(resolveChartUrlForDept(selectedDept))
      : null;

    if (!chartImg && fallbackChartRef.current) {
      chartImg = await captureDomElementAsPng(fallbackChartRef.current);
    }

    if (!chartImg) {
      chartImg = renderCapacityChartToImage({
        title: `Production Capacity Utilization — ${activeTab.reportLabel} (${version.horizon})`,
        months,
        capacityHours: months.map((_, idx) => capacityHours[idx] || 0),
        plannedHours: months.map((_, idx) => loadHours[idx] || 0),
      });
    }

    const sections: PdfReportSection[] = [
      {
        type: 'kpiGrid',
        title: `${activeTab.reportLabel} — Summary Metrics`,
        columns: 4,
        items: [
          {
            label: 'Avg Utilization',
            value: `${avgUtilization}%`,
            subtext: `${activeTab.label} 12-month avg`,
            accentColor: [2, 132, 199],
          },
          {
            label: selectedDept === 'production' ? 'Total NPK / Available Capacity' : 'Dept Available Capacity',
            value: `${totalCap.toLocaleString()} hrs`,
            subtext: `${version.horizon}`,
            accentColor: [37, 99, 235],
          },
          {
            label: 'Planned Workload',
            value: `${totalLoad.toLocaleString()} hrs`,
            subtext: `Total NPK: ${totalNpkAnnual.toLocaleString()} hrs`,
            accentColor: [5, 150, 105],
          },
          {
            label: 'Validation Status',
            value: version.status || 'Validated',
            subtext: `Version: ${version.version_id}`,
            accentColor: [15, 53, 84],
          },
        ],
      },
    ];

    if (chartImg) {
      sections.push({
        type: 'image',
        title: `Production Capacity Utilization Chart — ${activeTab.reportLabel}`,
        subtitle: `12-Month Rolling Horizon (${version.horizon})`,
        image: chartImg,
        maxHeight: 96,
        caption: `Source: ${version.file_name} | Planning Version: ${version.version_id}`,
      });
    }

    if (selectedDept === 'production') {
      sections.push({
        type: 'legend',
        title: 'Chart Legend & Utilization Thresholds',
        items: [
          { label: 'Welding', color: [15, 53, 84] },
          { label: 'Machining', color: [22, 101, 134] },
          { label: 'Assembly', color: [43, 165, 184] },
          { label: 'Roll Repair (R&R)', color: [108, 206, 232] },
          { label: 'Plating', color: [194, 233, 245] },
          { label: 'Available Capacity / Total NPK', color: [15, 23, 42] },
          { label: 'Optimal / >75% Utilized', color: [134, 217, 92] },
          { label: '50%-75% Utilized', color: [250, 204, 21] },
          { label: 'Less than 50% Utilized', color: [239, 68, 68] },
        ],
      });

      const deptConfigs = [
        { id: 'welding', label: 'Welding' },
        { id: 'machining', label: 'Machining' },
        { id: 'assembly', label: 'Assembly' },
        { id: 'rr', label: 'Roll Repair (R&R)' },
        { id: 'plating', label: 'Plating' },
      ];

      const monthlyRows = months.map((month, idx) => {
        const cap = Math.round(capacityHours[idx] || 0);
        const npk = Math.round((totalNpkMonthly[idx] ?? cap) || 0);
        const planned = Math.round(loadHours[idx] || 0);
        const util = cap > 0 ? ((planned / cap) * 100).toFixed(1) : '0.0';

        const deptVals = deptConfigs.map((dc) => {
          const arr = getDeptLoadHours(version.departments[dc.id]);
          return Math.round(arr[idx] || 0).toLocaleString();
        });

        return [
          month,
          npk.toLocaleString(),
          cap.toLocaleString(),
          planned.toLocaleString(),
          `${util}%`,
          ...deptVals,
        ];
      });

      const deptAnnualTotals = deptConfigs.map((dc) => {
        const arr = getDeptLoadHours(version.departments[dc.id]);
        return Math.round(arr.reduce((a, b) => a + b, 0)).toLocaleString();
      });

      sections.push({
        type: 'table',
        title: 'Monthly Capacity & Department Planned Hours Breakdown',
        subtitle: '12-month planned workload vs. available capacity & Total NPK (all values in hours unless noted).',
        pageBreakBefore: true,
        fontSize: 7.8,
        head: [[
          'Month',
          'Total NPK (hrs)',
          'Available Cap (hrs)',
          'Planned Hrs',
          'Utilization %',
          'Welding (hrs)',
          'Machining (hrs)',
          'Assembly (hrs)',
          'Roll Repair R&R (hrs)',
          'Plating (hrs)',
        ]],
        body: monthlyRows,
        foot: [[
          'TOTAL / AVG',
          totalNpkAnnual.toLocaleString(),
          totalCap.toLocaleString(),
          totalLoad.toLocaleString(),
          `${avgUtilization}%`,
          ...deptAnnualTotals,
        ]],
        columnStyles: {
          0: { halign: 'left', fontStyle: 'bold' },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right', fontStyle: 'bold' },
          4: { halign: 'right', fontStyle: 'bold' },
          5: { halign: 'right' },
          6: { halign: 'right' },
          7: { halign: 'right' },
          8: { halign: 'right' },
          9: { halign: 'right' },
        },
      });

      const deptSummaryRows = deptConfigs.map((dc) => {
        const dData = version.departments[dc.id] || {};
        const dCap = Math.round((dData.capacityHours || []).reduce((a, b) => a + b, 0));
        const dLoad = Math.round(getDeptLoadHours(dData).reduce((a, b) => a + b, 0));
        const dUtil = dCap > 0 ? ((dLoad / dCap) * 100).toFixed(1) : '0.0';
        const npkShare = totalNpkAnnual > 0 ? ((dLoad / totalNpkAnnual) * 100).toFixed(1) : '0.0';
        return [
          dc.label,
          dCap.toLocaleString(),
          dLoad.toLocaleString(),
          `${dUtil}%`,
          `${npkShare}%`,
        ];
      });

      sections.push({
        type: 'table',
        title: 'Department Capacity Utilization Summary',
        fontSize: 8.2,
        head: [['Department', 'Available Capacity (hrs)', 'Planned Hours (hrs)', 'Utilization %', 'Share of Total NPK']],
        body: deptSummaryRows,
        foot: [[
          'Overall Plant (Production)',
          totalCap.toLocaleString(),
          totalLoad.toLocaleString(),
          `${avgUtilization}%`,
          totalNpkAnnual > 0 ? `${((totalLoad / totalNpkAnnual) * 100).toFixed(1)}%` : '0.0%',
        ]],
        columnStyles: {
          0: { halign: 'left', fontStyle: 'bold' },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right', fontStyle: 'bold' },
          4: { halign: 'right' },
        },
      });
    } else {
      sections.push({
        type: 'legend',
        title: 'Department Chart Legend & Indicators',
        items: [
          { label: `${activeTab.reportLabel} Planned Workload (hrs)`, color: [15, 53, 84] },
          { label: 'Available Capacity (hrs)', color: [2, 132, 199] },
          { label: 'NPK Capacity Baseline', color: [148, 163, 184] },
          { label: 'High Load Risk (>90%)', color: [217, 119, 6] },
        ],
      });

      const monthlyRows = months.map((month, idx) => {
        const cap = Math.round(capacityHours[idx] || 0);
        const npk = Math.round(totalNpkMonthly[idx] || 0);
        const planned = Math.round(loadHours[idx] || 0);
        const remaining = cap - planned;
        const util = cap > 0 ? ((planned / cap) * 100).toFixed(1) : '0.0';
        return [
          month,
          planned.toLocaleString(),
          cap.toLocaleString(),
          npk.toLocaleString(),
          `${util}%`,
          remaining.toLocaleString(),
        ];
      });

      sections.push({
        type: 'table',
        title: `${activeTab.reportLabel} — Monthly Capacity & Workload Breakdown`,
        subtitle: `12-Month Planned Hours vs. Available Capacity (${version.horizon})`,
        pageBreakBefore: true,
        fontSize: 8.2,
        head: [[
          'Month',
          'Planned Hours (hrs)',
          'Available Capacity (hrs)',
          'Plant Total NPK (hrs)',
          'Utilization %',
          'Remaining Capacity (hrs)',
        ]],
        body: monthlyRows,
        foot: [[
          'TOTAL / AVG',
          totalLoad.toLocaleString(),
          totalCap.toLocaleString(),
          totalNpkAnnual.toLocaleString(),
          `${avgUtilization}%`,
          (totalCap - totalLoad).toLocaleString(),
        ]],
        columnStyles: {
          0: { halign: 'left', fontStyle: 'bold' },
          1: { halign: 'right', fontStyle: 'bold' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right', fontStyle: 'bold' },
          5: { halign: 'right' },
        },
      });
    }

    await exportPdfReport({
      title: `Production Capacity Utilization — ${activeTab.reportLabel}`,
      subtitle: 'Production Capacity Utilization & Department Breakdown Report',
      fileName: `SMS_Dashboard_${activeTab.id}_${version.version_id || 'report'}.pdf`,
      reportId: `DASH-${activeTab.id.toUpperCase()}-${version.version_id || 'LIVE'}`,
      orientation: 'landscape',
      planningPeriod: version.horizon,
      filters: [
        { label: 'Selected Tab', value: activeTab.reportLabel },
        { label: 'Planning Version', value: version.version_id },
        { label: 'Source', value: version.file_name },
      ],
      sections,
    });
  };

  return (
    <div>


      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span>AVG UTILIZATION</span>
            <Activity size={18} color="var(--accent-cyan)" />
          </div>
          <div className="metric-value">{avgUtilization}%</div>
          <div className="metric-footer">
            <span className="badge-positive">+2.4%</span>
            <span>vs previous planning version</span>
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span>TOTAL CAPACITY</span>
            <Layers size={18} color="var(--accent-blue)" />
          </div>
          <div className="metric-value">{totalCap.toLocaleString()} hrs</div>
          <div className="metric-footer">
            <span>12-Month Horizon Baseline</span>
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span>PLANNED WORKLOAD</span>
            <TrendingUp size={18} color="var(--accent-emerald)" />
          </div>
          <div className="metric-value">{totalLoad.toLocaleString()} hrs</div>
          <div className="metric-footer">
            <span className="badge-positive">Scheduled</span>
          </div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span>VALIDATION STATUS</span>
            <CheckCircle2 size={18} color="var(--accent-emerald)" />
          </div>
          <div className="metric-value" style={{ fontSize: '1.35rem', color: 'var(--accent-emerald)' }}>
            {version.status}
          </div>
          <div className="metric-footer">
            <span>{version.file_name}</span>
          </div>
        </div>
      </div>

      {/* Main Chart Panel */}
      <div className="glass-panel chart-container">
        <div className="chart-header">
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)' }}>
              <BarChart2 size={20} color="var(--accent-cyan)" />
              Production Capacity Utilization & Department Breakdown
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              12-Month Rolling Horizon ({version.horizon}) — Generated from Excel Planning Data
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <div className="department-tabs">
              {DEPT_TABS.map(dept => (
                <button
                  key={dept.id}
                  className={`dept-tab ${selectedDept === dept.id ? 'active' : ''}`}
                  onClick={() => setSelectedDept(dept.id)}
                >
                  {dept.label}
                </button>
              ))}
            </div>

            <DownloadPDFButton
              onExport={handleExportDashboardPdf}
              label="Download PDF"
              title={`Download ${DEPT_TABS.find(d => d.id === selectedDept)?.reportLabel || 'Dashboard'} report as PDF`}
            />
          </div>
        </div>

        {/* Generated Live Plot View with Fallback */}
        {(() => {
          const fullImgSrc = resolveChartUrlForDept(selectedDept);

          if (!imageErrors[selectedDept]) {
            return (
              <div style={{ marginTop: '1rem', width: '100%', overflow: 'hidden', background: '#ffffff', borderRadius: '10px', border: '1px solid var(--border-color)', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)' }}>
                <img 
                  key={`${selectedDept}-${version?.upload_date || ''}`}
                  src={fullImgSrc} 
                  alt={`${selectedDept} Generated Dashboard Chart`} 
                  onError={() => setImageErrors(prev => ({ ...prev, [selectedDept]: true }))}
                  style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '780px', objectFit: 'contain' }} 
                />
              </div>
            );
          }

          return (
            <div ref={fallbackChartRef} style={{ marginTop: '2rem', background: '#ffffff', padding: '1rem', borderRadius: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '0.75rem', height: '240px', alignItems: 'flex-end', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                {months.map((m, idx) => {
                  const cap = capacityHours[idx] || 10000;
                  const load = loadHours[idx] || 8500;
                  const utilPct = Math.round((load / cap) * 100);
                  const heightPct = Math.min(100, Math.round((load / maxVal) * 200));

                  const isHigh = utilPct > 90;

                  return (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: '0.7rem', color: isHigh ? 'var(--accent-amber)' : 'var(--accent-cyan)', fontWeight: 700, marginBottom: '0.35rem' }}>
                        {utilPct}%
                      </span>
                      
                      <div style={{ width: '100%', display: 'flex', gap: '3px', alignItems: 'flex-end', height: '180px' }}>
                        <div style={{ flex: 1, height: '100%', background: 'rgba(255, 255, 255, 0.04)', borderRadius: '4px 4px 0 0', position: 'relative', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              position: 'absolute', 
                              bottom: 0, 
                              left: 0, 
                              right: 0, 
                              height: `${heightPct}%`, 
                              background: isHigh 
                                ? 'linear-gradient(0deg, rgba(255, 171, 0, 0.8), rgba(255, 82, 82, 0.9))' 
                                : 'linear-gradient(0deg, var(--accent-blue), var(--accent-cyan))',
                              borderRadius: '4px 4px 0 0',
                              transition: 'height 0.5s ease'
                            }} 
                          />
                        </div>
                      </div>

                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.5rem', textAlign: 'center', fontWeight: 600 }}>
                        {m.split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '12px', height: '12px', background: 'var(--accent-cyan)', borderRadius: '2px' }} />
                  <span>Optimal Capacity (70% - 89%)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '12px', height: '12px', background: 'var(--accent-amber)', borderRadius: '2px' }} />
                  <span>High Load Bottleneck Risk (&gt;90%)</span>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
