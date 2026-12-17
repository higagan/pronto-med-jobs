-- ════════════════════════════════════════════════════════════════════════
-- Remove founder analytics.
--
-- PERMANENT: deletes all recorded product events and the links between
-- anonymous visitors and users. Export product_events first if you may want
-- the history.
--
-- Kept on purpose: notification_delivery_log (send-notification writes email
-- outcomes to it) and job_posts.filled_at (used by the booking flow).
-- ════════════════════════════════════════════════════════════════════════

-- The trigger goes first: it writes to product_events on every application,
-- so dropping the table alone would stop professionals from applying.
DROP TRIGGER IF EXISTS trg_application_submitted_analytics ON public.applications;

DO $$
DECLARE
  f RECORD;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS signature
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'track_application_submitted_event',
        'link_anonymous_to_user',
        'founder_specialty_bucket',
        'admin_get_cron_status',
        'admin_get_slow_query_count',
        'admin_get_event_counts',
        'admin_get_founder_dashboard',
        'admin_get_application_funnel',
        'admin_get_hospital_funnel',
        'admin_get_dropoff_analysis',
        'admin_get_acquisition_breakdown',
        'admin_get_user_journeys',
        'admin_get_session_timeline',
        'admin_get_founder_recovery',
        'admin_get_recovery_detail',
        'admin_get_founder_actions',
        'admin_get_founder_metric_verification',
        'admin_get_founder_metric_records',
        'admin_get_founder_reconciliation',
        'admin_get_analytics_confidence',
        'admin_get_analytics_test_suite',
        'admin_get_hospital_leaderboards',
        '_analytics_session_key',
        '_analytics_norm_source',
        '_analytics_funnel_steps',
        '_analytics_biggest_leak',
        '_analytics_period_delta',
        '_analytics_session_dropoff_stage',
        '_analytics_dropoff_counts',
        '_analytics_journey_status',
        '_recovery_dropoff_stage',
        '_recovery_segment_key',
        '_recovery_high_intent',
        '_mask_phone',
        '_event_job_ref',
        '_founder_action_row',
        '_verification_metric',
        '_reconciliation_row',
        '_test_row'
      )
  LOOP
    EXECUTE format('DROP FUNCTION %s', f.signature);
  END LOOP;
END $$;

DROP VIEW IF EXISTS public.business_metrics;
DROP TABLE IF EXISTS public.user_anonymous_links;
DROP TABLE IF EXISTS public.product_events;
