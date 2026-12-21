'use client';

import React, { useState } from 'react';
import { FileDown, Loader2, AlertCircle } from 'lucide-react';

interface DownloadPDFButtonProps {
  onExport: () => Promise<void> | void;
  label?: string;
  disabled?: boolean;
  variant?: 'primary' | 'outline';
  size?: 'sm' | 'md';
  title?: string;
  style?: React.CSSProperties;
}

export const DownloadPDFButton: React.FC<DownloadPDFButtonProps> = ({
  onExport,
  label = 'Download PDF',
  disabled = false,
  variant = 'outline',
  size = 'sm',
  title = 'Export report as PDF',
  style,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (disabled || isExporting) return;

    setIsExporting(true);
    setErrorMsg(null);
    try {
      await onExport();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate PDF';
      console.error('PDF export error:', err);
      setErrorMsg(message);
      setTimeout(() => setErrorMsg(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const isDisabled = disabled || isExporting;
  const isSmall = size === 'sm';

  const baseStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          background: isDisabled
            ? '#94a3b8'
            : 'linear-gradient(135deg, #ea580c, #c2410c)',
          color: '#ffffff',
          border: 'none',
          boxShadow: isDisabled ? 'none' : '0 2px 8px rgba(234, 88, 12, 0.25)',
        }
      : {
          background: isDisabled ? '#f1f5f9' : '#ffffff',
          color: isDisabled ? '#94a3b8' : '#0f2942',
          border: `1px solid ${isDisabled ? '#cbd5e1' : '#ea580c'}`,
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
        };

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
      <button
        type="button"
        onClick={handleClick}
        disabled={isDisabled}
        title={errorMsg ? `Export error: ${errorMsg}` : title}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.4rem',
          padding: isSmall ? '0.45rem 0.85rem' : '0.6rem 1.1rem',
          borderRadius: '8px',
          fontSize: isSmall ? '0.78rem' : '0.85rem',
          fontWeight: 700,
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          whiteSpace: 'nowrap',
          transition: 'all 0.2s ease',
          ...baseStyle,
          ...style,
        }}
      >
        {isExporting ? (
          <>
            <Loader2 size={isSmall ? 14 : 16} className="animate-spin" />
            <span>Generating PDF...</span>
          </>
        ) : (
          <>
            <FileDown size={isSmall ? 15 : 17} />
            <span>{label}</span>
          </>
        )}
      </button>

      {errorMsg && (
        <span
          role="alert"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            fontSize: '0.7rem',
            color: '#dc2626',
            fontWeight: 600,
          }}
        >
          <AlertCircle size={12} />
          {errorMsg}
        </span>
      )}
    </div>
  );
};
