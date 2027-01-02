// Turns the "suggest an app" form into an app data file and a GitHub link that opens it ready to propose.
// GitHub forks the repository and opens the pull request for the visitor; nothing is sent to this site.
export interface Suggestion {
  name: string;
  cluster: string;
  replaces: string; // comma-separated, as typed
  summary: string;
  website: string;
  repo: string;
  licence: { value: string; kind: string; source: string };
  lines: { sign: string; text: string; source: string }[];
}

export const slug = (name: string) =>
  name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// JSON strings are valid YAML double-quoted strings, so typed text can never break the file.
const q = (s: string) => JSON.stringify(s.trim().replace(/\s+/g, ' '));

export function toYaml(s: Suggestion, today: string): string {
  const replaces = s.replaces.split(',').map((r) => r.trim()).filter(Boolean);
  return `name: ${q(s.name)}
cluster: ${s.cluster}
replaces: [${replaces.map(q).join(', ')}]
summary: ${q(s.summary)}
website: ${q(s.website)}
repo: ${q(s.repo)}
licence:
  value: ${q(s.licence.value)}
  kind: ${s.licence.kind}
  source: ${q(s.licence.source)}
  checked: "${today}"
# "+" = free when self-hosted, "-" = paid or missing
reality:
${s.lines.map((l) => `  - sign: "${l.sign}"
    text: ${q(l.text)}
    source: ${q(l.source)}
    checked: "${today}"`).join('\n')}
# Know any of these? Replace "not checked" with the answer and add source and checked lines like the ones above.
requirements:
  value: not checked
running_cost:
  value: not checked
import_path:
  value: not checked
last_release:
  value: not checked
updated: "${today}"
`;
}

export const newFileUrl = (repoUrl: string, id: string, yaml: string) =>
  `${repoUrl}/new/main/src/data/apps?${new URLSearchParams({ filename: `${id}.yaml`, value: yaml })}`;
