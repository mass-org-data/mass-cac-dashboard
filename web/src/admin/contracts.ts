export const applicationRoles = ['Teacher', 'Cluster Officer', 'Leadership'] as const;
export type ApplicationRole = typeof applicationRoles[number];

export interface CentreAssignment {
  id: string;
  centre: string;
  label: string;
  status: 'Active' | 'Inactive';
  startsAt: string;
  endsAt: string | null;
  version: number;
}
export interface AdministrationUser {
  id: string;
  email: string | null;
  displayName?: string | null;
  emailConfirmed: boolean;
  role: ApplicationRole;
  status: 'Active' | 'Inactive';
  version: number;
  pending: {id: string; action: 'deactivate' | 'reactivate' | 'resetPassword' | 'editLogin'; state: 'pending' | 'retry'; email?: string} | null;
  assignments: CentreAssignment[];
}
export interface AdministrationDirectory {
  users: AdministrationUser[];
  more: boolean;
  pendingCreates?: Array<{id: string; email: string; displayName: string; role: ApplicationRole}>;

}
export interface AdministrationResult {state: 'complete' | 'retry' | 'failed'; failure?: string; replayed?: boolean}
export type AdministrationCall = <T>(body: Record<string, string | number>) => Promise<T>;
export class AdministrationError extends Error {
  constructor(public code: string) { super(code); }
}

export interface CatalogRow {id: string; status: 'Active' | 'Inactive'; version: number}
export interface CatalogCentre extends CatalogRow {label: string; staff: string[]}
export interface CatalogDonor extends CatalogRow {label: string}
export interface CatalogYear extends CatalogRow {startsOn: string; endsBefore: string}
export interface CatalogAssignment {centre: string; year: string; donor: string | null; version: number}
export interface AdministrationCatalog {
  centres: CatalogCentre[];
  donors: CatalogDonor[];
  years: CatalogYear[];
  assignments: CatalogAssignment[];
}
