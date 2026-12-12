import React from 'react';
import { BenchmarkItem } from '../lib/api';
import { BarChart3, Target, ShieldAlert } from 'lucide-react';
import { DownloadPDFButton } from './common/DownloadPDFButton';
import { exportPdfReport } from '../utils/pdfExport';

interface BenchmarksViewProps {
  benchmarks: BenchmarkItem[];
}

export const BenchmarksView: React.FC<BenchmarksViewProps> = ({ benchmarks }) => {
  const defaultBenchmarks: BenchmarkItem[] = benchmarks.length > 0 ? benchmarks : [
    { id: 1, department: 'production', name: 'Overall Production Plant', target_utilization: 88.0, max_threshold: 95.0, historical_baseline: 82.0, description: 'Plant-wide target capacity baseline.' },
    { id: 2, department: 'welding', name: 'Heavy Welding Division', target_utilization: 85.0, max_threshold: 92.0, historical_baseline: 79.0, description: 'Heavy welding shop capacity threshold.' },
    { id: 3, department: 'machining', name: 'Precision Machining Workshop', target_utilization: 90.0, max_threshold: 98.0, historical_baseline: 85.5, description: 'CNC milling & lathe precision capacity.' },
    { id: 4, department: 'rr', name: 'Roll Repair & Refurbishment', target_utilization: 82.0, max_threshold: 90.0, historical_baseline: 77.0, description: 'Roll shop refurb contract load target.' },
    { id: 5, department: 'plating', name: 'Surface Plating Unit', target_utilization: 80.0, max_threshold: 88.0, historical_baseline: 75.0, description: 'Chemical & electroplating throughput target.' }
  ];

  const handleExportBenchmarksPdf = async () => {
    const count = defaultBenchmarks.length || 1;
    const avgTarget = (
      defaultBenchmarks.reduce((sum, b) => sum + Number(b.target_utilization || 0), 0) / count
    ).toFixed(1);
    const avgMax = (
      defaultBenchmarks.reduce((sum, b) => sum + Number(b.max_threshold || 0), 0) / count
    ).toFixed(1);
    const avgBaseline = (
      defaultBenchmarks.reduce((sum, b) => sum + Number(b.historical_baseline || 0), 0) / count
    ).toFixed(1);

    const rows = defaultBenchmarks.map((item, idx) => {
      const targetVsBase = (item.target_utilization - item.historical_baseline).toFixed(1);
      const headroom = (item.max_threshold - item.target_utilization).toFixed(1);
      return [
        idx + 1,
        item.name,
        item.department.toUpperCase(),
        `${item.target_utilization}%`,
        `${item.max_threshold}%`,
        `${item.historical_baseline}%`,
        `+${targetVsBase}% / +${headroom}%`,
        'Active Rule',
        item.description || '—',
      ];
    });

    await exportPdfReport({
      title: 'Department Capacity Benchmarks & Target Thresholds',
      subtitle: 'Configured utilization targets, bottleneck risk thresholds, and historical performance baselines.',
      fileName: 'SMS_Department_Benchmarks_Report.pdf',
      reportId: 'BENCH-TARGETS',
      orientation: 'portrait',
      planningPeriod: 'Enterprise Plant Standards',
      filters: [
        { label: 'Data Source', value: benchmarks.length > 0 ? 'Central Database' : 'Default Plant Benchmarks' },
        { label: 'Active Rules', value: String(defaultBenchmarks.length) },
      ],
      sections: [
        {
          type: 'kpiGrid',
          title: 'Benchmark Comparison Summary',
          columns: 4,
          items: [
            {
              label: 'Departments Tracked',
              value: `${defaultBenchmarks.length}`,
              subtext: 'Active benchmark rules',
              accentColor: [2, 132, 199],
            },
            {
              label: 'Avg Target Utilization',
              value: `${avgTarget}%`,
              subtext: 'Planned optimal load',
              accentColor: [5, 150, 105],
            },
            {
              label: 'Avg Max Risk Threshold',
              value: `${avgMax}%`,
              subtext: 'Bottleneck alert ceiling',
              accentColor: [217, 119, 6],
            },
            {
              label: 'Avg Historical Baseline',
              value: `${avgBaseline}%`,
              subtext: 'Prior plant average',
              accentColor: [15, 53, 84],
            },
          ],
        },
        {
          type: 'table',
          title: 'Department Capacity Benchmarks Comparison',
          fontSize: 7.8,
          cellPadding: 2.0,
          head: [[
            '#',
            'Department / Unit Name',
            'Code',
            'Target Util.',
            'Max Risk',
            'Hist. Baseline',
            'Target vs Base / Buffer',
            'Status',
            'Description',
          ]],
          body: rows,
          foot: [[
            '',
            'AVERAGE ACROSS UNITS',
            `${defaultBenchmarks.length} Units`,
            `${avgTarget}%`,
            `${avgMax}%`,
            `${avgBaseline}%`,
            '',
            'All Active',
            '',
          ]],
          columnStyles: {
            0: { halign: 'center', cellWidth: 8 },
            1: { fontStyle: 'bold', cellWidth: 34 },
            2: { halign: 'center', cellWidth: 16 },
            3: { halign: 'right', fontStyle: 'bold', cellWidth: 16 },
            4: { halign: 'right', cellWidth: 16 },
            5: { halign: 'right', cellWidth: 18 },
            6: { halign: 'center', cellWidth: 24 },
            7: { halign: 'center', cellWidth: 16 },
            8: { cellWidth: 38 },
          },
        },
      ],
    });
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-main)' }}>
            <BarChart3 color="var(--accent-cyan)" size={24} />
            Department Capacity Benchmarks & Targets
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: 0 }}>
            Configured target thresholds stored in Central Database and synced across planning validation pipelines.
          </p>
        </div>

        <DownloadPDFButton
          onExport={handleExportBenchmarksPdf}
          label="Download PDF"
          disabled={defaultBenchmarks.length === 0}
          title="Download Department Capacity Benchmarks comparison report as PDF"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {defaultBenchmarks.map((item) => (
          <div 
            key={item.id} 
            style={{ 
              background: '#ffffff', 
              border: '1px solid #cbd5e1', 
              borderRadius: '10px', 
              padding: '1.5rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>{item.name}</h4>
                <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
                  {item.department}
                </span>
              </div>
              <Target size={20} color="var(--accent-blue)" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  <span>Target Utilization</span>
                  <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>{item.target_utilization}%</span>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${item.target_utilization}%` }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  <span>Max Risk Threshold</span>
                  <span style={{ color: 'var(--accent-amber)', fontWeight: 700 }}>{item.max_threshold}%</span>
                </div>
                <div className="progress-bar-bg">
                  <div 
                    className="progress-bar-fill" 
                    style={{ 
                      width: `${item.max_threshold}%`,
                      background: 'linear-gradient(90deg, var(--accent-amber), var(--accent-rose))'
                    }} 
                  />
                </div>
              </div>
            </div>

            <div style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              <span>Historical Baseline: <strong style={{ color: 'var(--text-muted)' }}>{item.historical_baseline}%</strong></span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldAlert size={12} color="var(--accent-cyan)" />
                Active Rule
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
