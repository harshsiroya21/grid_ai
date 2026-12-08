import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { uploadCSV, uploadCSVText, getSampleData, getMetrics } from '../api/api';
import { saveBillToDatabase } from '../api/supabaseClient';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import {
  Upload, FileText, Download, Database, Save,
  CheckCircle2, FolderOpen, AlertTriangle, ArrowRightLeft
} from 'lucide-react';
import LiquidGlassButton from '../components/LiquidGlassButton';

export default function DataInput() {
  const {
    mode,
    switchMode,
    data,
    setData,
    setMetrics,
    rawCsv,
    setRawCsv,
    setActiveBillName,
    setSavedBillsOpen,
  } = useApp();
  const { user, openAuthModal } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [savingToDb, setSavingToDb] = useState(false);
  const [billName, setBillName] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [mismatchInfo, setMismatchInfo] = useState(null);

  const activeMode = mode || 'residential';
  const preview = data;

  const uploadTextToMode = async (csvText, fileName, targetMode) => {
    const res = await uploadCSVText(csvText, targetMode);
    setRawCsv(csvText, targetMode);
    setData(res.data, targetMode);
    setActiveBillName(fileName, targetMode);
    try {
      const m = await getMetrics(targetMode);
      setMetrics(m.data.metrics, targetMode);
    } catch {}
    return res.data;
  };

  const onDrop = async (files) => {
    if (!files.length) return;
    setUploading(true);
    setIsSaved(false);
    setMismatchInfo(null);
    const file = files[0];
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    let text = '';
    try {
      text = await file.text();
      const formData = new FormData();
      formData.append('file', file);
      const res = await uploadCSV(formData, activeMode);
      setRawCsv(text, activeMode);
      setData(res.data, activeMode);
      setActiveBillName(cleanName, activeMode);
      setBillName(cleanName);
      toast.success(`Uploaded ${res.data.rows} rows (${activeMode} mode)`);
      try {
        const m = await getMetrics(activeMode);
        setMetrics(m.data.metrics, activeMode);
      } catch {}
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.code === 'MODE_MISMATCH' || errData?.code === 'MISSING_INDUSTRIAL_COLUMNS') {
        setMismatchInfo({
          message: errData.error,
          code: errData.code,
          detectedMode: errData.detected_mode,
          matchedColumns: errData.matched_columns || [],
          pendingCsv: text,
          pendingName: cleanName,
        });
      }
      toast.error(errData?.error || 'Upload failed');
    }
    setUploading(false);
  };

  const handleSwitchAndUpload = async () => {
    if (!mismatchInfo?.pendingCsv) return;
    const targetMode = mismatchInfo.detectedMode;
    if (targetMode !== 'residential' && targetMode !== 'industrial') return;

    setUploading(true);
    try {
      await switchMode(targetMode);
      const resData = await uploadTextToMode(
        mismatchInfo.pendingCsv,
        mismatchInfo.pendingName,
        targetMode
      );
      setBillName(mismatchInfo.pendingName);
      setMismatchInfo(null);
      toast.success(
        `Switched to ${targetMode === 'industrial' ? 'Industry' : 'Home'} mode and loaded ${resData.rows} rows`
      );
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to switch mode and upload');
    }
    setUploading(false);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
  });

  const loadSample = async () => {
    setUploading(true);
    setIsSaved(false);
    setMismatchInfo(null);
    try {
      const sampleRes = await getSampleData(activeMode);
      const csv = sampleRes.data.csv;
      const sampleName = `Sample ${activeMode === 'industrial' ? 'Industrial' : 'Residential'} Bill`;
      const resData = await uploadTextToMode(csv, sampleName, activeMode);
      setBillName(sampleName);
      toast.success(`Sample ${activeMode} data loaded (${resData.rows} rows)`);
    } catch {
      toast.error('Failed to load sample data');
    }
    setUploading(false);
  };

  const handleSaveToDatabase = async () => {
    if (!user) {
      toast('Please sign in to save datasets to database');
      openAuthModal('signin');
      return;
    }
    if (!preview || !rawCsv) {
      toast.error('Upload or load a dataset first');
      return;
    }

    setSavingToDb(true);
    try {
      const { error } = await saveBillToDatabase({
        user_id: user.id,
        name: billName || `${preview.mode} Bill - ${new Date().toLocaleDateString()}`,
        mode: activeMode,
        row_count: preview.rows,
        columns: preview.columns,
        raw_csv: rawCsv,
        preview_data: preview.preview,
      });

      if (error) throw error;
      setIsSaved(true);
      toast.success('Dataset successfully saved to PostgreSQL database!');
    } catch (err) {
      toast.error('Failed to save to database: ' + err.message);
    } finally {
      setSavingToDb(false);
    }
  };

  const isIndustrial = activeMode === 'industrial';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Data <span className="serif-accent">Input</span>
        </h1>
        <p className="page-subtitle">
          Upload {isIndustrial ? 'Industrial facility' : 'Home residential'} CSV data or load from database
        </p>
      </div>

      <div className="glass-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div className="glass-card-title" style={{ margin: 0 }}>
            <Upload size={18} color={isIndustrial ? '#E5A54B' : '#10B981'} />
            Upload {isIndustrial ? 'Industrial' : 'Residential'} CSV File
          </div>
          <span className={`status-badge ${isIndustrial ? 'warning' : 'success'}`}>
            {isIndustrial ? 'Industry Mode Boundary Active' : 'Home Mode Boundary Active'}
          </span>
        </div>

        {mismatchInfo && (
          <div
            style={{
              background: 'rgba(229, 87, 79, 0.08)',
              border: '1px solid rgba(229, 87, 79, 0.28)',
              borderRadius: '14px',
              padding: '14px 16px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: '1 1 280px' }}>
              <AlertTriangle size={18} color="#E5574F" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#B91C1C' }}>
                  CSV Mode Mismatch — Upload Blocked
                </div>
                <div style={{ fontSize: '0.8rem', color: '#7F1D1D', marginTop: 2 }}>
                  {mismatchInfo.message}
                </div>
              </div>
            </div>

            {(mismatchInfo.detectedMode === 'industrial' || mismatchInfo.detectedMode === 'residential') && (
              <LiquidGlassButton
                variant={mismatchInfo.detectedMode === 'industrial' ? 'amber' : 'primary'}
                size="sm"
                rounded={24}
                onClick={handleSwitchAndUpload}
                disabled={uploading}
              >
                <ArrowRightLeft size={14} />
                Switch to {mismatchInfo.detectedMode === 'industrial' ? 'Industry' : 'Home'} Mode & Upload
              </LiquidGlassButton>
            )}
          </div>
        )}

        <div
          {...getRootProps()}
          className={`dropzone ${isDragActive ? 'active' : ''}`}
        >
          <input {...getInputProps()} />
          <div className="dropzone-icon">
            <FileText size={40} />
          </div>
          {isDragActive ? (
            <p>Drop your CSV file here...</p>
          ) : (
            <div>
              <p style={{ marginBottom: 8 }}>
                <strong>Drag & drop</strong> your {isIndustrial ? 'industrial' : 'residential'} CSV file here, or <strong>click</strong> to browse
              </p>
              <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Supports .csv files</p>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-md)', marginTop: 'var(--space-lg)', flexWrap: 'wrap' }}>
          <LiquidGlassButton variant="secondary" size="md" rounded={28} onClick={loadSample} disabled={uploading}>
            <Download size={16} />
            Load Sample {isIndustrial ? 'Industrial' : 'Residential'} Data
          </LiquidGlassButton>
          <LiquidGlassButton
            variant="secondary"
            size="md"
            rounded={28}
            onClick={() => setSavedBillsOpen(true)}
          >
            <FolderOpen size={16} color="#10B981" />
            Browse Saved DB Bills
          </LiquidGlassButton>
        </div>
      </div>

      {preview && (
        <div className="glass-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <div className="glass-card-title" style={{ margin: 0 }}>
              <Database size={18} color="#0EA5E9" />
              Data Preview - {preview.rows} rows, {preview.columns.length} columns
              <span className={`status-badge ${preview.mode === 'residential' ? 'success' : 'warning'}`}
                style={{ marginLeft: '12px' }}>
                {preview.mode === 'residential' ? 'Residential' : 'Industrial'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="text"
                placeholder="Dataset name..."
                value={billName}
                onChange={(e) => setBillName(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(0,0,0,0.1)',
                  background: 'rgba(255,255,255,0.7)',
                  fontSize: '0.8rem',
                  outline: 'none',
                }}
              />
              <LiquidGlassButton
                variant="primary"
                size="sm"
                rounded={28}
                padding="7px 16px"
                onClick={handleSaveToDatabase}
                disabled={savingToDb || isSaved}
              >
                {isSaved ? (
                  <>
                    <CheckCircle2 size={13} />
                    Saved in DB
                  </>
                ) : (
                  <>
                    <Save size={13} />
                    {savingToDb ? 'Saving...' : 'Save to DB'}
                  </>
                )}
              </LiquidGlassButton>
            </div>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {preview.columns.map(col => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.preview?.map((row, i) => (
                  <tr key={i}>
                    {preview.columns.map(col => (
                      <td key={col}>{String(row[col] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
