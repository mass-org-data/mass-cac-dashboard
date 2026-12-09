export function CentreNames({centres}: {centres: Array<{id: string; label: string}>}) {
  return centres.length ? <ul className="min-w-40 space-y-1 whitespace-normal break-words">{centres.map(centre => <li key={centre.id}>{centre.label}</li>)}</ul> : <>—</>;
}
