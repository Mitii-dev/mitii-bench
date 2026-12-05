# Semantic Release Planner

Build a React component that analyzes categorized Conventional Commits, recommends a semantic version increment, and generates release notes.

Implement the feature in `src/App.jsx`.

## Inputs

Provide:

- Current version input, accepting semantic versions in `MAJOR.MINOR.PATCH` format, optionally prefixed with `v`.
- Multiline commit input. Each commit is separated by a blank line. The first line is its Conventional Commit header; subsequent lines may contain a body or footer.
- An Analyze button.

## Conventional Commit parsing

Recognize headers in this format:

`type(scope)!: description`

The scope and `!` marker are optional.

Recognize these commit types:

- `feat`: Features
- `fix`: Bug Fixes
- `perf`: Performance Improvements
- `docs`: Documentation
- `style`: Styling
- `refactor`: Code Refactoring
- `test`: Tests
- `build`: Build System
- `ci`: Continuous Integration
- `chore`: Maintenance
- `revert`: Reverts

A commit is a breaking change when:

- Its header contains `!` immediately before the colon, or
- Its body/footer contains a line beginning with `BREAKING CHANGE:` or `BREAKING-CHANGE:`.

## Version recommendation

Apply these rules:

- Any breaking change: increment major and reset minor and patch to zero.
- Otherwise, any `feat` commit: increment minor and reset patch to zero.
- Otherwise, any `fix` or `perf` commit: increment patch.
- Otherwise: no release is required; keep the current version.

The highest-priority change determines the recommendation.

Support version rollover correctly. For example, `1.9.4` with a feature commit becomes `1.10.0`, and `1.9.4` with a breaking change becomes `2.0.0`.

## Release notes

Generate categorized release notes:

- Breaking Changes
- Features
- Bug Fixes
- Performance Improvements
- Other Changes

Include recognized commits in the appropriate category. Display each commit's description and scope when present. Do not include unrecognized or malformed commit headers.

Only show categories that contain commits.

## Validation and states

- Reject invalid semantic versions with a readable error.
- Show a readable error when no valid Conventional Commits are supplied.
- Ignore malformed commit entries rather than crashing.
- Show the number of recognized commits.
- Show the recommended increment (`major`, `minor`, `patch`, or `none`).
- Show the current version and recommended next version.
- Provide a no-release state when all recognized commits are non-release types.
- Re-analyzing changed inputs must replace previous results.

## Required test IDs

Use these exact `data-testid` values:

- `semantic-release-planner`
- `current-version`
- `commit-input`
- `analyze-release`
- `release-error`
- `recommended-version`
- `version-increment`
- `recognized-commit-count`
- `release-notes`
- `release-category`
- `release-commit`
- `no-release`

## Constraints

- Implement the feature in `src/App.jsx`.
- Use local React state only.
- Do not add external dependencies, backend services, or persistence.
- Keep the implementation focused on commit analysis and release-note generation.
