-- Saved insight G7IXtq7n on dashboard 2553455 (PostHog Preview project 842027).
-- Keep the native source.filters.dateRange and {filters} when updating it.
-- One immutable audit key counts once, including delivery after a lost reply.
WITH audited AS (
 SELECT properties.audit_key AS audit_key,
  argMax(properties.account_id,timestamp) AS account_id,
  argMax(properties.staff_name,timestamp) AS staff_name,
  argMax(properties.section,timestamp) AS section,
  argMax(properties.operation,timestamp) AS operation,
  min(timestamp) AS occurred_at
 FROM events
 WHERE event='ids_audited_row_change' AND {filters}
  AND properties.environment='preview' AND properties.source='supabase_audit'
 GROUP BY properties.audit_key
)
SELECT toDate(occurred_at) AS Day,
 CASE account_id
  WHEN '00000000-0000-4000-8000-0000000000a1' THEN 'Preview Leadership'
  WHEN '00000000-0000-4000-8000-0000000000b1' THEN 'Preview Teacher'
  WHEN '00000000-0000-4000-8000-0000000000b2' THEN 'Preview Cluster Officer'
  ELSE argMax(staff_name,occurred_at) END AS Staff,
 CASE section WHEN 'profiles' THEN 'Student profiles' WHEN 'attendance' THEN 'Attendance'
  WHEN 'assessments' THEN 'Assessments' WHEN 'visits' THEN 'Visits'
  WHEN 'morarji' THEN 'Morarji scholarship' WHEN 'admin' THEN 'Administration' ELSE section END AS View,
 countIf(operation='INSERT') AS Added, countIf(operation='UPDATE') AS Edited,
 account_id AS Account
FROM audited
GROUP BY Day,account_id,section
ORDER BY Day DESC,Staff,View
LIMIT 500
