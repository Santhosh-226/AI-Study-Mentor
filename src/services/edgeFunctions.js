import { supabase } from '@/lib/supabase';

async function readFunctionError(error) {
  const fallback = error?.message || 'Something went wrong.';
  if (!error?.context) return { message: fallback, code: null };
  const text = await error.context.text().catch(() => '');
  try {
    const body = JSON.parse(text);
    return { message: body.error || fallback, code: body.code ?? null };
  } catch {
    return { message: text || fallback, code: null };
  }
}

export async function invokeEdgeFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const { message, code } = await readFunctionError(error);
    throw Object.assign(new Error(message), { code });
  }
  return data;
}
