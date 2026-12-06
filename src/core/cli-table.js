/**
 * The CLI's command table: top-level commands with their subcommands, and the option names.
 * bin/sf.js parses its options from these sets, and `sf completion` prints its scripts from this
 * table, so the completions cannot drift from what the parser accepts. test/cli.test.js also checks
 * the table against the help text.
 */

/** Options that never take a value, so `--yes <id>` keeps <id> as a positional argument. */
export const BOOLEAN_FLAGS = new Set(['yes', 'json', 'open', 'paste', 'dry', 'unscheduled', 'replace', 'read-only', 'allow-raw', 'no-mcp', 'quiet', 'show-key', 'help', 'version', 'no-browser']);
/** Options that always take a value (`--name value` or `--name=value`). */
export const VALUE_FLAGS = new Set(['days', 'from', 'to', 'date', 'meal', 'recipe', 'list', 'limit', 'title', 'servings', 'seed', 'location', 'depth', 'token', 'host', 'port', 'cors']);

export const SHELLS = ['bash', 'zsh', 'fish'];

/** Command name -> its subcommands (empty when it has none). */
export const COMMAND_TABLE = {
  login: [],
  setup: [],
  logout: [],
  renew: [],
  status: [],
  whoami: [],
  schema: ['update'],
  plan: ['add', 'move', 'rm', 'clear', 'again', 'templates', 'template'],
  list: ['add', 'recipe', 'check', 'uncheck', 'rm', 'all'],
  search: [],
  discover: [],
  recipe: [],
  import: [],
  collections: [],
  pantry: ['add', 'move', 'expiry', 'use', 'unuse', 'rm'],
  storage: [],
  methods: [],
  describe: [],
  call: [],
  tools: [],
  serve: [],
  host: ['help'],
  completion: SHELLS,
  help: [],
};

const commands = () => Object.keys(COMMAND_TABLE);
const flagNames = () => [...BOOLEAN_FLAGS, ...VALUE_FLAGS].sort().map((f) => `--${f}`);
const withSubs = () => Object.entries(COMMAND_TABLE).filter(([, subs]) => subs.length);

function bash() {
  const cases = withSubs()
    .map(([name, subs]) => `    ${name}) COMPREPLY=($(compgen -W "${subs.join(' ')}" -- "$cur")) ;;`)
    .join('\n');
  return `# bash completion for sf. Load it with:  eval "$(sf completion bash)"
_sf() {
  local cur="\${COMP_WORDS[COMP_CWORD]}"
  if [[ "$cur" == --* ]]; then
    COMPREPLY=($(compgen -W "${flagNames().join(' ')}" -- "$cur"))
    return
  fi
  if [ "$COMP_CWORD" -eq 1 ]; then
    COMPREPLY=($(compgen -W "${commands().join(' ')}" -- "$cur"))
    return
  fi
  if [ "$COMP_CWORD" -eq 2 ]; then
    case "\${COMP_WORDS[1]}" in
${cases}
    esac
  fi
}
complete -F _sf sf
`;
}

function zsh() {
  const cases = withSubs()
    .map(([name, subs]) => `        ${name}) compadd -- ${subs.join(' ')} ;;`)
    .join('\n');
  return `#compdef sf
# zsh completion for sf. Load it with:  eval "$(sf completion zsh)"  (after compinit)
_sf() {
  if [[ "$words[CURRENT]" == --* ]]; then
    compadd -- ${flagNames().join(' ')}
    return
  fi
  if (( CURRENT == 2 )); then
    compadd -- ${commands().join(' ')}
  elif (( CURRENT == 3 )); then
    case "$words[2]" in
${cases}
    esac
  fi
}
compdef _sf sf
`;
}

function fish() {
  const lines = [
    '# fish completion for sf. Load it with:  sf completion fish | source',
    'complete -c sf -f',
    `complete -c sf -n __fish_use_subcommand -a "${commands().join(' ')}"`,
  ];
  for (const [name, subs] of withSubs()) {
    lines.push(`complete -c sf -n "__fish_seen_subcommand_from ${name}" -a "${subs.join(' ')}"`);
  }
  for (const f of BOOLEAN_FLAGS) lines.push(`complete -c sf -l ${f}`);
  for (const f of VALUE_FLAGS) lines.push(`complete -c sf -l ${f} -r`);
  return lines.join('\n') + '\n';
}

/** The completion script for one shell; throws for an unknown shell. */
export function completionScript(shell) {
  if (shell === 'bash') return bash();
  if (shell === 'zsh') return zsh();
  if (shell === 'fish') return fish();
  throw new Error(`Usage: sf completion <${SHELLS.join('|')}>`);
}
