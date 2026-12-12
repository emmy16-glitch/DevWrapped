// Apply the owner's public-visibility choices before a report is persisted.
// Returns a deep copy so the private in-memory report remains intact for its owner.
export function redact(report, visibility) {
  const copy = JSON.parse(JSON.stringify(report));
  delete copy.aiError;
  delete copy.publishError;
  delete copy.shareId;
  delete copy.connected;
  copy.visibility = visibility;

  if (!visibility.projects) {
    copy.repos = [];
    copy.categories = [];
    for (const skill of copy.skills || []) skill.evidence = [];
    for (const month of copy.monthly || []) {
      month.repos = [];
      month.keyCommits = [];
    }
  }

  if (!visibility.commits) {
    for (const month of copy.monthly || []) month.keyCommits = [];
  }

  if (!visibility.skills) {
    copy.skills = [];
    copy.languages = [];
    for (const repo of copy.repos || []) { repo.signals = []; repo.language = null; }
    for (const month of copy.monthly || []) {
      for (const repo of month.repos || []) { repo.signals = []; repo.language = null; }
    }
  }

  // AI prose may repeat project names or technology details. Do not allow it
  // to bypass the owner's project/technology visibility choices.
  if (copy.ai && (!visibility.projects || !visibility.skills)) {
    copy.ai = {
      ...copy.ai,
      archetype: "The Builder",
      projects: [],
      story: 'The owner chose to keep project and technology details private in this public Wrapped.',
      chapters: [],
      roadmap: [],
    };
  }

  return copy;
}
