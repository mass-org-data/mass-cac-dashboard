# Vercel feedback for Preview

- `G7p2FhRf_0lx` removes row action columns from Leadership CSV exports. The existing export authorization and filters still apply.
- `DNZMLh40Qj2V` adds one Morning and Evening form for a Monthly Meeting or Activity Day. One transaction saves both shift rosters using the existing version checks and immutable audit actions. The unfiltered register shows one centre event per date, session type and activity subtype while retaining individual student participation.
- `iraPGVNTvyxr` adds assessment marks by student for one selected centre, academic year and exam round. Search matches name or student ID, and the table sorts and pages on the server. A recorded score of zero displays separately from an unrecorded mark.
- `GrPlehqxZbl7` adds monthly classroom present, absent and leave days by student for one selected centre. Holidays and non-classroom records are excluded. No classroom marks displays as unrecorded.

The migration installs the reporting and combined-write functions, updates the existing attendance register grouping and advertises the new capabilities. It preserves current staff and profile visibility rules and does not activate feature gates.
