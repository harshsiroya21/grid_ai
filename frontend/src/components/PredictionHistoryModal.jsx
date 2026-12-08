import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getPredictionHistoryFromDatabase,
  deletePredictionFromDatabase,
  clearAllPredictionsFromDatabase
} from '../api/supabaseClient';
import { X, TrendingUp, Calendar, Cpu, Sparkles, Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import LiquidGlassButton from './LiquidGlassButton';

export default function PredictionHistoryModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !user) return;
    let active = true;
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const { data, error } = await getPredictionHistoryFromDatabase(user.id);
        if (error) throw error;
        if (active) {
          setHistory(data || []);
        }
      } catch (err) {
        toast.error('Failed to load predictions: ' + err.message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    fetchHistory();
    return () => { active = false; };
  }, [isOpen, user]);

  const handleDelete = async (predId) => {
    try {
      const { error } = await deletePredictionFromDatabase(predId);
      if (error) throw error;
      setHistory((prev) => prev.filter((p) => p.id !== predId));
      toast.success('Prediction deleted');
    } catch (err) {
      toast.error('Failed to delete: ' + err.message);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all prediction history logs?')) return;
    try {
      const { error } = await clearAllPredictionsFromDatabase(user.id);
      if (error) throw error;
      setHistory([]);
      toast.success('All prediction logs cleared');
    } catch (err) {
      toast.error('Failed to clear: ' + err.message);
    }
  };

  if (!isOpen) return null;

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
        <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <TrendingUp size={20} style={{ color: 'var(--accent-teal)' }} />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Prediction <span className="serif-accent">History</span>
              </h2>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>
              Audit log of all machine learning predictions stored in your PostgreSQL database.
            </p>
          </div>

          {history.length > 0 && (
            <LiquidGlassButton
              variant="danger"
              size="xs"
              rounded={28}
              padding="6px 14px"
              onClick={handleClearAll}
            >
              <Trash2 size={12} />
              Clear All
            </LiquidGlassButton>
          )}
        </div>

        {/* Content list */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              <Loader2 size={24} className="spin" style={{ margin: '0 auto 8px' }} />
              <p style={{ fontSize: '0.85rem' }}>Loading predictions from database...</p>
            </div>
          ) : history.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 20px',
                background: 'rgba(0,0,0,0.02)',
                borderRadius: '16px',
                border: '1px dashed rgba(0,0,0,0.1)',
              }}
            >
              <TrendingUp size={36} style={{ color: 'var(--text-muted)', opacity: 0.5, marginBottom: '12px' }} />
              <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', color: 'var(--text-main)' }}>
                No Predictions Saved Yet
              </h4>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Run an ML prediction in the Prediction tab, and each forecast will be automatically logged here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {history.map((record) => {
                const amount = Number(record.predicted_amount) > 0
                  ? Number(record.predicted_amount)
                  : (record.full_results?.predictions?.[0]?.predicted_bill
                     || record.input_features?.[0]?.predicted_bill
                     || record.input_features?.predicted_bill
                     || 0);

                return (
                  <div
                    key={record.id}
                    style={{
                      background: 'rgba(255, 255, 255, 0.7)',
                      border: '1px solid rgba(0, 0, 0, 0.07)',
                      borderRadius: '16px',
                      padding: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: '1.1rem',
                            color: 'var(--text-main)',
                          }}
                        >
                          ₹{amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </span>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: record.mode === 'industrial' ? 'rgba(232, 114, 154, 0.12)' : 'rgba(124, 108, 240, 0.12)',
                            color: record.mode === 'industrial' ? 'var(--accent-slate)' : 'var(--accent-purple)',
                            textTransform: 'capitalize',
                          }}
                        >
                          {record.mode} ({record.granularity || 'monthly'})
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Cpu size={12} />
                          Model: <strong style={{ color: 'var(--text-main)' }}>{record.best_model || 'Best ML Model'}</strong>
                        </span>
                        {record.confidence_lower && record.confidence_upper && (
                          <span>
                            Range: ₹{Math.round(record.confidence_lower)} - ₹{Math.round(record.confidence_upper)}
                          </span>
                        )}
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={12} />
                          {new Date(record.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          background: 'rgba(62, 207, 180, 0.1)',
                          color: 'var(--accent-teal)',
                          padding: '6px 10px',
                          borderRadius: '10px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Sparkles size={12} />
                        Saved in DB
                      </div>

                      <LiquidGlassButton
                        variant="iconDanger"
                        size="icon"
                        onClick={() => handleDelete(record.id)}
                        title="Delete entry"
                        aria-label="Delete prediction entry"
                      >
                        <Trash2 size={15} />
                      </LiquidGlassButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
