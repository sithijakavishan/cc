import { supabase } from './client';

interface InvokeFunctionOptions {
  name: string;
  body?: any;
  headers?: HeadersInit;
}

export const invokeEdgeFunction = async <T>(options: InvokeFunctionOptions): Promise<{ data: T | null; error: any }> => {
  const { name, body, headers } = options;

  try {
    const { data, error } = await supabase.functions.invoke<T>(name, {
      body,
      headers: {
        'Content-Type': 'application/json',
        ...(headers as Record<string, string>), // Explicitly cast to resolve type error
      },
    });

    if (error) {
      console.error(`Error invoking ${name} function:`, error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (err) {
    console.error(`Unexpected error invoking ${name} function:`, err);
    return { data: null, error: err };
  }
};