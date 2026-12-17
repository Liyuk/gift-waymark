# Security & Privacy Policy

## Local-First Privacy Posture

`gift-waymark` is designed as a **100% local-first** gifting decision workbench:
- The browser workbench (`docs/index.html`) operates entirely offline with zero telemetry, zero analytics trackers, zero external CDN calls, and zero affiliate links.
- People Archive notes and delivery checklists stay in your own browser's `localStorage` and export only when you explicitly download a local `.json` backup.
- The Python CLI and SQLite `ClueNotebookStore` store relationship clues and shared memories strictly on your local disk.

## AI Agent & MCP Security Boundary

When running `waymark mcp` (local `stdio` JSON-RPC 2.0 server):
- Diagnostic tools (`get_recipient_dossier`, `evaluate_gift_plan`, `check_confirm_before_surprise`, `draft_clarifying_questions`, `lint_clue_text`) are strictly **read-only**.
- Proposal tools (`propose_clue_from_chat`, `propose_retrospective_entry`) clamp agent inferences to `UnverifiedGuess` or `MentionedWish` (`PENDING_HUMAN_CONFIRMATION`) and enforce four-eyes approval (`approver_id` must be a distinct non-agent human ID) before writing to the notebook.
- Never share private recipient dossiers, real home addresses, or unredacted personal memories in public GitHub issues or pull requests.

## Reporting a Vulnerability

If you discover a security issue (such as HTML/XSS injection in the TypeScript renderer, MCP proposal boundary bypass, or path traversal in CLI/bundle scripts):
1. **Do not** open a public issue with exploit details.
2. Open a private GitHub Security Advisory via **Security → Advisories → Report a vulnerability** on `https://github.com/Liyuk/gift-waymark/security/advisories/new`.
3. Include minimal reproduction steps and the affected version/commit hash. You can expect an initial response within 7 days.
