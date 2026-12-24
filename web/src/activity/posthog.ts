import type {AnalyticsSink} from './tracker';

export interface AnalyticsConfig {token: string; host: string}

/** Load no analytics code and send nothing until explicitly configured. */
export async function posthogSink(config?: AnalyticsConfig): Promise<AnalyticsSink | undefined> {
  if (!config) return undefined;
  if (!/^phc_[A-Za-z0-9]+$/.test(config.token) || !['https://eu.i.posthog.com', 'https://us.i.posthog.com'].includes(config.host)) return undefined;
  // This bundle excludes remote session-replay/survey loaders. Everything is explicit.
  const {default: posthog} = await import('posthog-js/no-external');
  const client = posthog.init(config.token, {
    api_host: config.host,
    autocapture: false, capture_pageview: false, capture_pageleave: false,
    disable_session_recording: true, disable_surveys: true,
    advanced_disable_flags: true, advanced_disable_feature_flags: true,
    disable_external_dependency_loading: true,
    persistence: 'memory', person_profiles: 'identified_only',
    ip: false,
    // SDK defaults include browser URL/referrer/title. Keep only this allowlist.
    before_send: event => {
      if (!event || !['$identify', 'ids_section_used', 'ids_save_acknowledged'].includes(event.event)) return null;
      const properties = event.properties ?? {};
      event.properties = Object.fromEntries(Object.entries(properties).filter(([key]) =>
        ['token', 'distinct_id', '$anon_distinct_id', '$device_id', '$user_id', '$is_identified', '$process_person_profile', 'section', 'operation', 'role'].includes(key)));
      event.properties.$geoip_disable = true;
      return event;
    },
  }, 'mass-ids');
  if (!client) return undefined;
  return {identify: id => client.identify(id), reset: () => client.reset(), capture: (event, props) => { client.capture(event, props); }};
}
