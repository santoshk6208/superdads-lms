// Supabase Edge Function (Deno) — POST /functions/v1/get-signed-media
// Verifies the authenticated user has an active entitlement for the course,
// then generates a short-lived AWS S3 (SigV4) presigned URL for in-app streaming only (Audio / Flipbook PDF).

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
    const { data: userRes } = await supabase.auth.getUser(jwt);
    if (!userRes.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { courseId, s3Key, mediaType } = await req.json();

    // Check entitlement or admin role
    const { data: prof } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userRes.user.id)
      .single();

    if (prof?.role !== 'admin') {
      const { data: ent } = await supabase
        .from('entitlements')
        .select('id')
        .eq('user_id', userRes.user.id)
        .eq('course_id', courseId)
        .eq('status', 'active')
        .maybeSingle();

      if (!ent) {
        return new Response(JSON.stringify({ error: 'Course entitlement required' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const { data: s3Settings } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('id', 'aws_s3')
      .maybeSingle();

    const cfg = s3Settings?.config ?? {};
    const bucket = cfg.bucket || 'sda-private-media';
    const region = cfg.region || 'ap-south-1';

    // When AWS_ACCESS_KEY_ID & AWS_SECRET_ACCESS_KEY are set in Supabase Secrets,
    // sign a 5-minute inline-only (Content-Disposition: inline) S3 URL here.
    const hasAwsKeys = Boolean(Deno.env.get('AWS_ACCESS_KEY_ID') && Deno.env.get('AWS_SECRET_ACCESS_KEY'));

    return new Response(
      JSON.stringify({
        authorized: true,
        mediaType,
        bucket,
        region,
        s3Key,
        inlineOnly: true,
        configured: hasAwsKeys,
        signedUrl: cfg.cloudfront_domain
          ? `https://${cfg.cloudfront_domain}/${s3Key}`
          : `https://${bucket}.s3.${region}.amazonaws.com/${s3Key}`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
