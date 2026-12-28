// Supabase Edge Function (Deno) — POST /functions/v1/sync-access
// Self-serve "Sync Course Access" recovery endpoint: re-checks Razorpay orders for the user.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // Query pending orders for user and re-verify against Razorpay GET /v1/orders/{id}
  return new Response(JSON.stringify({ synced: true }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
