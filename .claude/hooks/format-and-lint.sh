#!/usr/bin/env bash
# PostToolUse hook for Arcade Vault: formats the file Claude just wrote/edited
# with Prettier and, for JS/TS files, runs ESLint --fix.
# Only acts on files inside this project, excluding referencias/.

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$(pwd)}"

FILE_PATH="$(jq -r '.tool_input.file_path // empty')"

# Nothing to do if no path was provided or the file no longer exists.
[ -z "$FILE_PATH" ] && exit 0
[ -f "$FILE_PATH" ] || exit 0

# Resolve to absolute path and ensure it lives inside the project.
case "$FILE_PATH" in
  "$PROJECT_DIR"/*) ;;
  *) exit 0 ;;
esac

REL_PATH="${FILE_PATH#"$PROJECT_DIR"/}"

# Skip reference material.
case "$REL_PATH" in
  referencias/*) exit 0 ;;
esac

cd "$PROJECT_DIR" || exit 0

# Prettier on every file type it supports (ignores are read from .prettierignore).
npx --no-install prettier --write --log-level warn "$FILE_PATH" >/dev/null 2>&1

# ESLint only applies to JS/TS sources.
case "$FILE_PATH" in
  *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs)
    LINT_OUTPUT="$(npx --no-install eslint --fix "$FILE_PATH" 2>&1)"
    LINT_STATUS=$?
    if [ $LINT_STATUS -ne 0 ]; then
      echo "ESLint encontró problemas en $REL_PATH que no se corrigieron automáticamente:" >&2
      echo "$LINT_OUTPUT" >&2
      # Exit 2 feeds this output back to Claude so it can fix the issues.
      exit 2
    fi
    ;;
esac

exit 0
