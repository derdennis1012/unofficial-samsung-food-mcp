/**
 * The CLI's command table: top-level commands with their subcommands, and the option names.
 * bin/sf.js parses its options from these sets, and `sf completion` prints its scripts from this
 * table. The subcommands are dispatched by `sub === '…'` branches in bin/sf.js, not read from here,
 * so test/cli.test.js parses those branches and fails when they differ from this table; it also
 * checks the table against the help text.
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
  plan: ['add', 'move', 'rm', 'delete', 'clear', 'again', 'previously', 'templates', 'template'],
  list: ['add', 'recipe', 'check', 'uncheck', 'rm', 'delete', 'all'],
  search: [],
  discover: [],
  recipe: [],
  import: [],
  collections: [],
  pantry: ['add', 'move', 'expiry', 'use', 'consume', 'unuse', 'rm', 'delete'],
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

const valueFlagNames = () => [...VALUE_FLAGS].sort().map((f) => `--${f}`);

function bash() {
  const cases = withSubs()
    .map(([name, subs]) => `        ${name}) COMPREPLY=($(compgen -W "${subs.join(' ')}" -- "$cur")) ;;`)
    .join('\n');
  return `# bash completion for sf. Load it with:  eval "$(sf completion bash)"
_sf() {
  local cur="\${COMP_WORDS[COMP_CWORD]}" prev="" i w skip=0
  local -a pos=()
  COMPREPLY=()
  (( COMP_CWORD > 0 )) && prev="\${COMP_WORDS[COMP_CWORD-1]}"
  if [[ "$cur" == --* ]]; then
    COMPREPLY=($(compgen -W "${flagNames().join(' ')}" -- "$cur"))
    return
  fi
  # A value that belongs to an option (--days 7, --days=7) is not a command or subcommand.
  case "$prev" in
    ${valueFlagNames().join('|')}|=) return ;;
  esac
  # The words before the cursor that are neither options nor option values.
  for ((i = 1; i < COMP_CWORD; i++)); do
    w="\${COMP_WORDS[i]}"
    if (( skip )); then
      [[ "$w" == "=" ]] || skip=0
      continue
    fi
    case "$w" in
      ${valueFlagNames().join('|')}) skip=1 ;;
      -*) ;;
      *) pos+=("$w") ;;
    esac
  done
  if [ "\${#pos[@]}" -eq 0 ]; then
    COMPREPLY=($(compgen -W "${commands().join(' ')}" -- "$cur"))
  elif [ "\${#pos[@]}" -eq 1 ]; then
    case "\${pos[0]}" in
${cases}
    esac
  fi
}
complete -F _sf sf
`;
}

function zsh() {
  const cases = withSubs()
    .map(([name, subs]) => `      ${name}) compadd -- ${subs.join(' ')} ;;`)
    .join('\n');
  return `#compdef sf
# zsh completion for sf. Load it with:  eval "$(sf completion zsh)"  (after compinit)
_sf() {
  local i w skip=0
  local -a pos
  pos=()
  if [[ "$words[CURRENT]" == --* ]]; then
    compadd -- ${flagNames().join(' ')}
    return
  fi
  # An option's value (--days 7) is not a command or subcommand.
  case "$words[CURRENT-1]" in
    ${valueFlagNames().join('|')}) return ;;
  esac
  # The words before the cursor that are neither options nor option values.
  for ((i = 2; i < CURRENT; i++)); do
    w="$words[i]"
    if (( skip )); then
      skip=0
      continue
    fi
    case "$w" in
      ${valueFlagNames().join('|')}) skip=1 ;;
      -*) ;;
      *) pos+=("$w") ;;
    esac
  done
  if (( \${#pos} == 0 )); then
    compadd -- ${commands().join(' ')}
  elif (( \${#pos} == 1 )); then
    case "$pos[1]" in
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
    // Offer the subcommands only until one of them is on the line.
    lines.push(`complete -c sf -n "__fish_seen_subcommand_from ${name}; and not __fish_seen_subcommand_from ${subs.join(' ')}" -a "${subs.join(' ')}"`);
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
