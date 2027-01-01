// Supabase Edge Function (Deno) — POST /functions/v1/admin-grant-access
// Allows Admin to grant or revoke an Offer's courses for any registered user.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.replace('Bearer ', '');
    const { data: caller } = await supabase.auth.getUser(jwt);
    if (!caller.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', caller.user.id)
      .single();

    if (callerProfile?.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { targetUserId, offerId, action } = await req.json();

    const { data: items } = await supabase
      .from('offer_items')
      .select('course_id')
      .eq('offer_id', offerId)
      .not('course_id', 'is', null);

    const courseIds = (items ?? []).map((i) => i.course_id as string);

    if (action === 'revoke') {
      await supabase
        .from('entitlements')
        .update({ status: 'revoked', revoked_at: new Date().toISOString() })
        .eq('user_id', targetUserId)
        .in('course_id', courseIds);
    } else {
      for (const cid of courseIds) {
        await supabase.from('entitlements').upsert(
          {
            user_id: targetUserId,
            course_id: cid,
            offer_id: offerId,
            status: 'active',
            revoked_at: null,
          },
          { onConflict: 'user_id,course_id' }
        );
      }
    }

    return new Response(JSON.stringify({ ok: true, courseIds }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
