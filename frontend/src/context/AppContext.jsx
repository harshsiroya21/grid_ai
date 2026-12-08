import { createContext, useCallback, useContext, useState } from 'react';
import { clearData, setConfig } from '../api/api';

const AppContext = createContext();

const emptyWorkspace = () => ({
  data: null,
  metrics: null,
  predictions: null,
  modelResults: null,
  suggestions: null,
  breakdown: null,
  rawCsv: '',
  activeBillName: '',
});

export function AppProvider({ children }) {
  const [mode, setModeState] = useState(null); // null = landing, 'residential' | 'industrial'
  const [pendingMode, setPendingMode] = useState(null);
  const [workspaces, setWorkspaces] = useState({
    residential: emptyWorkspace(),
    industrial: emptyWorkspace(),
  });
  const [loading, setLoading] = useState(false);
  const [savedBillsOpen, setSavedBillsOpen] = useState(false);
  const [predictionHistoryOpen, setPredictionHistoryOpen] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);

  const activeKey = mode === 'industrial' ? 'industrial' : 'residential';
  const activeWorkspace = workspaces[activeKey];

  const updateWorkspaceField = useCallback(
    (field, valOrUpdater, targetMode) => {
      setWorkspaces((prev) => {
        const key = (targetMode || activeKey) === 'industrial' ? 'industrial' : 'residential';
        const curr = prev[key];
        const nextVal = typeof valOrUpdater === 'function' ? valOrUpdater(curr[field]) : valOrUpdater;
        return {
          ...prev,
          [key]: {
            ...curr,
            [field]: nextVal,
          },
        };
      });
    },
    [activeKey]
  );

  const switchMode = useCallback(async (nextMode) => {
    setModeState(nextMode);
    if (nextMode === 'residential' || nextMode === 'industrial') {
      try {
        await setConfig(nextMode);
      } catch (e) {
        console.warn('Backend mode sync failed:', e);
      }
    }
  }, []);

  const setData = useCallback((v, targetMode) => updateWorkspaceField('data', v, targetMode), [updateWorkspaceField]);
  const setMetrics = useCallback((v, targetMode) => updateWorkspaceField('metrics', v, targetMode), [updateWorkspaceField]);
  const setPredictions = useCallback((v, targetMode) => updateWorkspaceField('predictions', v, targetMode), [updateWorkspaceField]);
  const setModelResults = useCallback((v, targetMode) => updateWorkspaceField('modelResults', v, targetMode), [updateWorkspaceField]);
  const setSuggestions = useCallback((v, targetMode) => updateWorkspaceField('suggestions', v, targetMode), [updateWorkspaceField]);
  const setBreakdown = useCallback((v, targetMode) => updateWorkspaceField('breakdown', v, targetMode), [updateWorkspaceField]);
  const setRawCsv = useCallback((v, targetMode) => updateWorkspaceField('rawCsv', v, targetMode), [updateWorkspaceField]);
  const setActiveBillName = useCallback((v, targetMode) => updateWorkspaceField('activeBillName', v, targetMode), [updateWorkspaceField]);

  const clearAllData = useCallback(async (targetMode) => {
    const key = (targetMode || activeKey) === 'industrial' ? 'industrial' : 'residential';
    try {
      await clearData(key);
    } catch (e) {
      console.warn('Backend clear failed:', e);
    }
    setWorkspaces((prev) => ({
      ...prev,
      [key]: emptyWorkspace(),
    }));
  }, [activeKey]);

  const resetSessionWorkspaces = useCallback(() => {
    setModeState(null);
    setPendingMode(null);
    setWorkspaces({
      residential: emptyWorkspace(),
      industrial: emptyWorkspace(),
    });
    setSavedBillsOpen(false);
    setPredictionHistoryOpen(false);
  }, []);

  const value = {
    mode,
    setMode: switchMode,
    switchMode,
    pendingMode,
    setPendingMode,
    resetSessionWorkspaces,
    data: activeWorkspace.data,
    setData,
    metrics: activeWorkspace.metrics,
    setMetrics,
    predictions: activeWorkspace.predictions,
    setPredictions,
    modelResults: activeWorkspace.modelResults,
    setModelResults,
    suggestions: activeWorkspace.suggestions,
    setSuggestions,
    breakdown: activeWorkspace.breakdown,
    setBreakdown,
    loading,
    setLoading,
    rawCsv: activeWorkspace.rawCsv,
    setRawCsv,
    activeBillName: activeWorkspace.activeBillName,
    setActiveBillName,
    savedBillsOpen,
    setSavedBillsOpen,
    predictionHistoryOpen,
    setPredictionHistoryOpen,
    setupModalOpen,
    setSetupModalOpen,
    clearAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
