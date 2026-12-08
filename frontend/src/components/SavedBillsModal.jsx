import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { getSavedBillsFromDatabase, deleteSavedBillFromDatabase } from '../api/supabaseClient';
import { uploadCSVText, getMetrics } from '../api/api';
import { X, Trash2, ArrowUpRight, FileSpreadsheet, Calendar, Table, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import LiquidGlassButton from './LiquidGlassButton';

export default function SavedBillsModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { mode, switchMode, setData, setMetrics, setActiveBillName } = useApp();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingBillId, setLoadingBillId] = useState(null);
  const [showAllModes, setShowAllModes] = useState(false);

  useEffect(() => {
    if (!isOpen || !user) return;
    let active = true;
    const fetchBills = async () => {
      setLoading(true);
      try {
        const { data, error } = await getSavedBillsFromDatabase(user.id);
        if (error) throw error;
        if (active) {
          setBills(data || []);
        }
      } catch (err) {
        toast.error('Failed to load saved bills: ' + err.message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    fetchBills();
    return () => { active = false; };
  }, [isOpen, user]);

  const handleLoadBill = async (bill) => {
    const targetMode = bill.mode || mode || 'residential';
    if (mode && bill.mode && bill.mode !== mode) {
      const ok = window.confirm(
        `"${bill.name}" is a ${bill.mode} dataset, while you are in ${mode} mode. Switch to ${bill.mode === 'industrial' ? 'Industry' : 'Home'} mode and load it?`
      );
      if (!ok) return;
    }

    setLoadingBillId(bill.id);
    try {
      if (bill.raw_csv) {
        await switchMode(targetMode);
        const res = await uploadCSVText(bill.raw_csv, targetMode);
        setData(res.data, targetMode);
        setActiveBillName(bill.name, targetMode);

        try {
          const m = await getMetrics(targetMode);
          setMetrics(m.data.metrics, targetMode);
        } catch {}

        toast.success(`Loaded "${bill.name}" into ${targetMode === 'industrial' ? 'Industry' : 'Home'} Dashboard!`);
        onClose();
        navigate('/dashboard');
      } else {
        toast.error('Raw CSV content not found for this bill');
      }
    } catch (err) {
      toast.error('Failed to load dataset into server: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoadingBillId(null);
    }
  };

  const handleDeleteBill = async (billId, billName) => {
    if (!window.confirm(`Delete "${billName}" from database?`)) return;
    try {
      const { error } = await deleteSavedBillFromDatabase(billId);
      if (error) throw error;
      setBills((prev) => prev.filter((b) => b.id !== billId));
      toast.success('Bill deleted from database');
    } catch (err) {
      toast.error('Failed to delete: ' + err.message);
    }
  };

  if (!isOpen) return null;

  const visibleBills = mode && !showAllModes
    ? bills.filter((b) => b.mode === mode)
    : bills;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '680px',
          width: '90%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '32px',
          borderRadius: '28px',
          position: 'relative',
        }}
      >
        {/* Close Button */}
        <LiquidGlassButton
          variant="icon"
          size="icon"
          onClick={onClose}
          aria-label="Close modal"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
          }}
        >
          <X size={16} />
        </LiquidGlassButton>

        {/* Header */}
        <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', paddingRight: '36px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FileSpreadsheet size={20} style={{ color: '#10B981' }} />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Saved <span className="serif-accent">Datasets</span> & Bills
              </h2>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>
              {mode && !showAllModes
                ? `Showing ${mode === 'industrial' ? 'Industry' : 'Home'} datasets only.`
                : 'Stored in PostgreSQL database. Select any past dataset to reload it.'}
            </p>
          </div>

          {mode && (
            <LiquidGlassButton
              variant="secondary"
              size="xs"
              rounded={24}
              onClick={() => setShowAllModes((v) => !v)}
            >
              {showAllModes ? `Only ${mode === 'industrial' ? 'Industry' : 'Home'}` : 'Show All Modes'}
            </LiquidGlassButton>
          )}
        </div>

        {/* Content list */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              <Loader2 size={24} className="spin" style={{ margin: '0 auto 8px' }} />
              <p style={{ fontSize: '0.85rem' }}>Loading bills from database...</p>
            </div>
          ) : visibleBills.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 20px',
                background: 'rgba(0,0,0,0.02)',
                borderRadius: '16px',
                border: '1px dashed rgba(0,0,0,0.1)',
              }}
            >
              <FileSpreadsheet size={36} style={{ color: 'var(--text-muted)', opacity: 0.5, marginBottom: '12px' }} />
              <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', color: 'var(--text-main)' }}>
                No {mode && !showAllModes ? (mode === 'industrial' ? 'Industry' : 'Home') : ''} Saved Bills Found
              </h4>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Upload a bill in the Data Input page and click "Save to DB" to store it permanently.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {visibleBills.map((bill) => (
                <div
                  key={bill.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.7)',
                    border: '1px solid rgba(0, 0, 0, 0.07)',
                    borderRadius: '16px',
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: '0.92rem',
                          color: 'var(--text-main)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {bill.name}
                      </span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: bill.mode === 'industrial' ? 'rgba(232, 114, 154, 0.12)' : 'rgba(124, 108, 240, 0.12)',
                          color: bill.mode === 'industrial' ? 'var(--accent-slate)' : 'var(--accent-purple)',
                          textTransform: 'capitalize',
                        }}
                      >
                        {bill.mode}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Table size={12} />
                        {bill.row_count} rows
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={12} />
                        {new Date(bill.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <LiquidGlassButton
                      onClick={() => handleLoadBill(bill)}
                      disabled={loadingBillId === bill.id}
                      variant="primary"
                      size="xs"
                      rounded={28}
                      padding="7px 14px"
                    >
                      {loadingBillId === bill.id ? (
                        <>
                          <Loader2 size={12} className="spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          Load Bill
                          <ArrowUpRight size={13} />
                        </>
                      )}
                    </LiquidGlassButton>
                    <LiquidGlassButton
                      variant="iconDanger"
                      size="icon"
                      onClick={() => handleDeleteBill(bill.id, bill.name)}
                      title="Delete bill"
                      aria-label={`Delete ${bill.name}`}
                    >
                      <Trash2 size={15} />
                    </LiquidGlassButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
