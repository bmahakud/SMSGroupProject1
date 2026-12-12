import React from 'react';
import { PlanningVersion } from '../lib/api';
import { History, FileText, CheckCircle, Clock } from 'lucide-react';
import { DownloadPDFButton } from './common/DownloadPDFButton';
import { exportPdfReport } from '../utils/pdfExport';

interface HistoryViewProps {
  versions: PlanningVersion[];
  onSelectVersion: (version: PlanningVersion) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ versions, onSelectVersion }) => {
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return dateStr;
    return dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleExportHistoryPdf = async () => {
    const validatedCount = versions.filter(
      (v) => String(v.status).toLowerCase() === 'validated'
    ).length;

    const rows = versions.map((ver, idx) => [
      idx + 1,
      ver.version_id,
      ver.month_name,
      ver.horizon || '—',
      formatDate(ver.upload_date),
      ver.uploaded_by || '—',
      ver.file_name || '—',
      ver.file_size || '—',
      ver.status || 'Validated',
      `${ver.processing_time_ms ?? 0} ms`,
      ver.validation_warnings && ver.validation_warnings.length > 0
        ? ver.validation_warnings.join('; ')
        : 'None',
    ]);

    await exportPdfReport({
      title: 'Planning Version History & Audit Log',
      subtitle: 'Complete list of stored enterprise capacity planning versions, ingestion metadata, and validation results.',
      fileName: 'SMS_Planning_Version_History.pdf',
      reportId: 'HIST-ALL-VERSIONS',
      orientation: 'landscape',
      planningPeriod: 'All Stored Versions',
      filters: [
        { label: 'Total Versions', value: String(versions.length) },
        { label: 'Validated Versions', value: String(validatedCount) },
      ],
      sections: [
        {
          type: 'kpiGrid',
          title: 'Version Repository Summary',
          columns: 3,
          items: [
            {
              label: 'Total Stored Versions',
              value: `${versions.length}`,
              subtext: 'All historical snapshots',
              accentColor: [2, 132, 199],
            },
            {
              label: 'Validated Versions',
              value: `${validatedCount}`,
              subtext: 'Passed capacity checks',
              accentColor: [5, 150, 105],
            },
            {
              label: 'Latest Version',
              value: versions[0]?.version_id || 'N/A',
              subtext: versions[0]?.month_name || '—',
              accentColor: [15, 53, 84],
            },
          ],
        },
        {
          type: 'table',
          title: `Stored Planning Versions (${versions.length})`,
          fontSize: 7.2,
          cellPadding: 1.6,
          head: [[
            '#',
            'Version ID',
            'Planning Month',
            'Horizon',
            'Upload Date',
            'Uploaded By',
            'File Name',
            'Size',
            'Status',
            'Validation',
            'Warnings / Notes',
          ]],
          body: rows,
          columnStyles: {
            0: { halign: 'center', cellWidth: 8 },
            1: { fontStyle: 'bold', cellWidth: 26 },
            2: { cellWidth: 22 },
            3: { cellWidth: 26 },
            4: { cellWidth: 20 },
            5: { cellWidth: 28 },
            6: { cellWidth: 38 },
            7: { halign: 'right', cellWidth: 14 },
            8: { halign: 'center', cellWidth: 18 },
            9: { halign: 'right', cellWidth: 18 },
            10: { cellWidth: 55 },
          },
        },
      ],
    });
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-main)' }}>
            <History color="var(--accent-cyan)" size={24} />
            Permanent Planning Version History
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Stored in Secure Enterprise Database with full multi-department historical metrics.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ background: 'rgba(0, 210, 255, 0.1)', color: 'var(--accent-cyan)', padding: '0.4rem 0.85rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid rgba(0, 210, 255, 0.3)' }}>
            {versions.length} Version(s) Stored
          </div>

          <DownloadPDFButton
            onExport={handleExportHistoryPdf}
            label="Download PDF"
            disabled={versions.length === 0}
            title="Download all planning version history records as PDF"
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {versions.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No historical versions retrieved.
          </div>
        ) : (
          versions.map((ver) => (
            <div
              key={ver.version_id}
              onClick={() => onSelectVersion(ver)}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent-cyan)';
                e.currentTarget.style.background = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.background = '#ffffff';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '8px', background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText color="var(--accent-cyan)" size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                    {ver.version_id} — {ver.month_name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'flex', gap: '1rem' }}>
                    <span>Uploaded by: {ver.uploaded_by}</span>
                    <span>•</span>
                    <span>File: {ver.file_name} ({ver.file_size})</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--accent-emerald)', fontSize: '0.8rem', fontWeight: 600 }}>
                    <CheckCircle size={14} />
                    <span>{ver.status}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={12} />
                    <span>{ver.processing_time_ms} ms validation</span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
