import { supabase } from '@/lib/supabase';

export async function fetchSessions() {
  const { data, error } = await supabase
    .from('chat_sessions')
    .select('*, documents!document_id(id, title, status)')
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Failed to load sessions: ${error.message}`);
  return data;
}

export async function createSession(title, documentId) {
  const { data, error } = await supabase
    .from('chat_sessions')
    .insert({
      title: title || 'New conversation',
      document_id: documentId || null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create session: ${error.message}`);
  return data;
}

export async function deleteSession(sessionId) {
  const { error } = await supabase.from('chat_sessions').delete().eq('id', sessionId);
  if (error) throw new Error(`Failed to delete session: ${error.message}`);
}

export async function renameSession(sessionId, title) {
  const { error } = await supabase
    .from('chat_sessions')
    .update({ title, updated_at: new Date().toISOString() })
    .eq('id', sessionId);

  if (error) throw new Error(`Failed to rename session: ${error.message}`);
}

export async function fetchMessages(sessionId) {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(`Failed to load messages: ${error.message}`);
  return data;
}

export async function updateSessionDocument(sessionId, documentId) {
  const { error } = await supabase
    .from('chat_sessions')
    .update({ document_id: documentId, updated_at: new Date().toISOString() })
    .eq('id', sessionId);

  if (error) throw new Error(`Failed to update session: ${error.message}`);
}

export async function askTutor(sessionId, documentId, question) {
  const { data, error } = await supabase.functions.invoke('study-assistant', {
    body: { sessionId, documentId, question },
  });

  if (error) {
    const message = typeof error === 'object' && error.context
      ? await error.context.text().then((t) => { try { return JSON.parse(t).error || t; } catch { return t; } }).catch(() => 'The tutor is unavailable. Please try again.')
      : error.message || 'The tutor is unavailable. Please try again.';
    throw new Error(message);
  }
  return data;
}

export async function fetchReadyDocuments() {
  const { data, error } = await supabase
    .from('documents')
    .select('id, title, status')
    .eq('status', 'ready')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to load documents: ${error.message}`);
  return data;
}
