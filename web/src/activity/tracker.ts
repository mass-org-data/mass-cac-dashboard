import type {Rpc} from '../session/backend';

export const SECTIONS = ['overview', 'profiles', 'attendance', 'assessments', 'visits', 'morarji', 'donors', 'admin', 'about'] as const;
export type Section = typeof SECTIONS[number];
export interface AnalyticsSink {
  identify(id: string): void;
  reset(): void;
  capture(event: string, properties: Record<string, string | number>): void;
}

/** No values, names, URLs, query text or record IDs may enter analytics. */
export function createActivityTracker(rpc: Rpc, sink?: AnalyticsSink, now = Date.now) {
  let user: string | null = null;
  let role = '';
  let generation = 0;
  const sent = new Set<string>();
  const pending = new Set<string>();
  const attempted = new Map<string, number>();
  const safe = (run: () => void) => { try { run(); } catch { /* Analytics cannot break IDS. */ } };
  return {
    actor: () => user,
    identity(id: string | null, nextRole = '') {
      if (id !== user) {
        generation++; sent.clear(); pending.clear(); attempted.clear();
        safe(() => sink?.reset());
        user = id;
        if (id) safe(() => sink?.identify(id));
      }
      role = nextRole;
    },
    section(section: Section) {
      if (!user || !SECTIONS.includes(section)) return;
      // One meaningful section use per account/day/device; server deduplicates devices.
      const day = new Date(now() + 330 * 60_000).toISOString().slice(0, 10);
      const key = `${day}|${section}`;
      if (sent.has(key) || pending.has(key)) return;
      if (attempted.has(key) && now() - attempted.get(key)! < 60_000) return;
      attempted.set(key, now());
      const activeGeneration = generation;
      pending.add(key);
      safe(() => sink?.capture('ids_section_used', {section, role}));
      // No raw RPC arguments are forwarded. Server derives account, role and time.
      void rpc('record_ids_usage', {p_section: section}).then(() => {
        if (activeGeneration === generation) sent.add(key);
      }).catch(() => { /* Missing migration/offline telemetry never signs staff out. */ }).finally(() => {
        if (activeGeneration === generation) pending.delete(key);
      });
    },
    saved(section: Section, operation: string, request?: string) {
      if (!user) return;
      // Only allowlisted operation names are supplied by the backend adapter.
      const key = request ? `save|${operation}|${request}` : null;
      if (key && sent.has(key)) return;
      if (key) sent.add(key);
      safe(() => sink?.capture('ids_save_acknowledged', {section, operation, role}));
    },
  };
}

export const TRACKED_WRITES: Record<string, Section> = {
  save_classroom_register: 'attendance', save_centre_holiday: 'attendance',
  save_student_session_register: 'attendance', save_combined_student_session: 'attendance',
  save_important_day: 'attendance', convert_attendance_session_register: 'attendance',
  record_assessment_batch: 'assessments', record_assessment: 'assessments',
  register_student_once: 'profiles', correct_profile: 'profiles', correct_student: 'profiles',
  save_student_profile_year_v2: 'profiles', promote_student: 'profiles',
  record_visit: 'visits', save_morarji_outcome: 'morarji',
};
