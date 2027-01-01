// Supabase Edge Function (Deno) — POST /functions/v1/admin-grant-access
// Grants or revokes an Offer's courses for a user by source (offer_id) without clobbering other valid grants,
// and records an immutable audit_logs entry.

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

    const { targetUserId, offerId, action, expiresAt, reason } = await req.json();

    const { data: items } = await supabase
      .from('offer_items')
      .select('course_id')
      .eq('offer_id', offerId)
      .not('course_id', 'is', null);

    const courseIds = (items ?? []).map((i) => i.course_id as string);

    if (action === 'revoke') {
      for (const cid of courseIds) {
        await supabase.rpc('revoke_entitlement_source', {
          p_user_id: targetUserId,
          p_course_id: cid,
          p_source_type: 'admin',
          p_source_id: String(offerId),
          p_reason: reason || 'admin_revoked',
        });
      }
    } else {
      for (const cid of courseIds) {
        await supabase.rpc('grant_course_entitlement', {
          p_user_id: targetUserId,
          p_course_id: cid,
          p_offer_id: offerId,
          p_order_id: null,
          p_source_type: 'admin',
          p_source_id: String(offerId),
          p_starts_at: new Date().toISOString(),
          p_expires_at: expiresAt || null,
        });
      }
    }

    await supabase.from('audit_logs').insert({
      actor_user_id: caller.user.id,
      action: action === 'revoke' ? 'entitlement.admin_revoked' : 'entitlement.admin_granted',
      target_type: 'user_offer',
      target_id: `${targetUserId}:${offerId}`,
      metadata: { courseIds, expiresAt: expiresAt || null, reason: reason || null },
    });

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
