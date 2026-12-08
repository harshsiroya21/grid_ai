import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if valid credentials are provided
export const isSupabaseConfigured = () => {
  return (
    typeof supabaseUrl === 'string' &&
    typeof supabaseAnonKey === 'string' &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project-id') &&
    supabaseAnonKey.length > 20 &&
    !supabaseAnonKey.includes('your-anon-key')
  );
};

// Create the live client if configured, or a dummy client
export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// ============================================================================
// Auth Services
// ============================================================================

export const signInWithGoogle = async () => {
  if (!isSupabaseConfigured() || !supabase) {
    // Demo mode login
    const demoUser = {
      id: 'demo-user-123',
      email: 'alex.demo@electrobill.io',
      user_metadata: {
        full_name: 'Alex Rivera',
        avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
      },
    };
    localStorage.setItem('electrobill_demo_user', JSON.stringify(demoUser));
    return { data: { user: demoUser }, error: null };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  return { data, error };
};

export const signInWithEmail = async (email, password) => {
  if (!isSupabaseConfigured() || !supabase) {
    const demoUser = {
      id: 'demo-user-123',
      email,
      user_metadata: {
        full_name: email.split('@')[0],
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      },
    };
    localStorage.setItem('electrobill_demo_user', JSON.stringify(demoUser));
    return { data: { user: demoUser }, error: null };
  }

  return await supabase.auth.signInWithPassword({ email, password });
};

export const signUpWithEmail = async (email, password, fullName) => {
  if (!isSupabaseConfigured() || !supabase) {
    const demoUser = {
      id: 'demo-user-123',
      email,
      user_metadata: {
        full_name: fullName || email.split('@')[0],
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      },
    };
    localStorage.setItem('electrobill_demo_user', JSON.stringify(demoUser));
    return { data: { user: demoUser }, error: null };
  }

  return await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });
};

export const signOut = async () => {
  if (!isSupabaseConfigured() || !supabase) {
    localStorage.removeItem('electrobill_demo_user');
    return { error: null };
  }
  return await supabase.auth.signOut();
};

export const getSession = async () => {
  if (!isSupabaseConfigured() || !supabase) {
    const demoUserStr = localStorage.getItem('electrobill_demo_user');
    if (demoUserStr) {
      try {
        const user = JSON.parse(demoUserStr);
        return { data: { session: { user } }, error: null };
      } catch {
        return { data: { session: null }, error: null };
      }
    }
    return { data: { session: null }, error: null };
  }
  return await supabase.auth.getSession();
};

// ============================================================================
// Database Services (PostgreSQL via Supabase or LocalStorage Fallback)
// ============================================================================

// 1. Saved Bills
export const saveBillToDatabase = async ({ user_id, name, mode, row_count, columns, raw_csv, preview_data, metrics }) => {
  if (!isSupabaseConfigured() || !supabase) {
    const localBills = JSON.parse(localStorage.getItem('electrobill_saved_bills') || '[]');
    const newBill = {
      id: 'bill-' + Date.now(),
      user_id: user_id || 'demo-user-123',
      name: name || `${mode === 'residential' ? 'Residential' : 'Industrial'} Bill - ${new Date().toLocaleDateString()}`,
      mode,
      row_count,
      columns,
      raw_csv,
      preview_data,
      metrics,
      created_at: new Date().toISOString(),
    };
    localBills.unshift(newBill);
    localStorage.setItem('electrobill_saved_bills', JSON.stringify(localBills.slice(0, 30)));
    return { data: newBill, error: null };
  }

  const { data, error } = await supabase
    .from('saved_bills')
    .insert([
      {
        user_id,
        name: name || `${mode === 'residential' ? 'Residential' : 'Industrial'} Bill - ${new Date().toLocaleDateString()}`,
        mode,
        row_count,
        columns,
        raw_csv,
        preview_data,
        metrics,
      },
    ])
    .select()
    .single();

  return { data, error };
};

export const getSavedBillsFromDatabase = async (user_id) => {
  if (!isSupabaseConfigured() || !supabase) {
    const localBills = JSON.parse(localStorage.getItem('electrobill_saved_bills') || '[]');
    return { data: localBills, error: null };
  }

  const { data, error } = await supabase
    .from('saved_bills')
    .select('*')
    .eq('user_id', user_id)
    .order('created_at', { ascending: false });

  return { data, error };
};

export const deleteSavedBillFromDatabase = async (billId) => {
  if (!isSupabaseConfigured() || !supabase) {
    let localBills = JSON.parse(localStorage.getItem('electrobill_saved_bills') || '[]');
    localBills = localBills.filter((b) => b.id !== billId);
    localStorage.setItem('electrobill_saved_bills', JSON.stringify(localBills));
    return { error: null };
  }

  const { error } = await supabase.from('saved_bills').delete().eq('id', billId);
  return { error };
};

// 2. Prediction History
export const savePredictionToDatabase = async ({
  user_id,
  bill_id,
  mode,
  predicted_amount,
  confidence_lower,
  confidence_upper,
  granularity,
  best_model,
  input_features,
  full_results,
}) => {
  if (!isSupabaseConfigured() || !supabase) {
    const localPredictions = JSON.parse(localStorage.getItem('electrobill_prediction_history') || '[]');
    const record = {
      id: 'pred-' + Date.now(),
      user_id: user_id || 'demo-user-123',
      bill_id,
      mode,
      predicted_amount,
      confidence_lower,
      confidence_upper,
      granularity,
      best_model,
      input_features,
      full_results,
      created_at: new Date().toISOString(),
    };
    localPredictions.unshift(record);
    localStorage.setItem('electrobill_prediction_history', JSON.stringify(localPredictions.slice(0, 50)));
    return { data: record, error: null };
  }

  const { data, error } = await supabase
    .from('prediction_history')
    .insert([
      {
        user_id,
        bill_id,
        mode,
        predicted_amount,
        confidence_lower,
        confidence_upper,
        granularity,
        best_model,
        input_features,
        full_results,
      },
    ])
    .select()
    .single();

  return { data, error };
};

export const getPredictionHistoryFromDatabase = async (user_id) => {
  if (!isSupabaseConfigured() || !supabase) {
    const localPredictions = JSON.parse(localStorage.getItem('electrobill_prediction_history') || '[]');
    return { data: localPredictions, error: null };
  }

  const { data, error } = await supabase
    .from('prediction_history')
    .select('*')
    .eq('user_id', user_id)
    .order('created_at', { ascending: false });

  return { data, error };
};

export const deletePredictionFromDatabase = async (predId) => {
  if (!isSupabaseConfigured() || !supabase) {
    let localPredictions = JSON.parse(localStorage.getItem('electrobill_prediction_history') || '[]');
    localPredictions = localPredictions.filter((p) => p.id !== predId);
    localStorage.setItem('electrobill_prediction_history', JSON.stringify(localPredictions));
    return { error: null };
  }

  const { error } = await supabase.from('prediction_history').delete().eq('id', predId);
  return { error };
};

export const clearAllPredictionsFromDatabase = async (user_id) => {
  if (!isSupabaseConfigured() || !supabase) {
    localStorage.removeItem('electrobill_prediction_history');
    return { error: null };
  }

  const { error } = await supabase.from('prediction_history').delete().eq('user_id', user_id);
  return { error };
};

// 3. Model Comparisons
export const saveModelComparisonToDatabase = async ({ user_id, bill_id, mode, best_model, models }) => {
  if (!isSupabaseConfigured() || !supabase) {
    const local = JSON.parse(localStorage.getItem('electrobill_model_comparisons') || '[]');
    const record = {
      id: 'comp-' + Date.now(),
      user_id: user_id || 'demo-user-123',
      bill_id,
      mode,
      best_model,
      models,
      created_at: new Date().toISOString(),
    };
    local.unshift(record);
    localStorage.setItem('electrobill_model_comparisons', JSON.stringify(local.slice(0, 30)));
    return { data: record, error: null };
  }

  const { data, error } = await supabase
    .from('model_comparisons')
    .insert([{ user_id, bill_id, mode, best_model, models }])
    .select()
    .single();

  return { data, error };
};
