"""Scoped Read + Proposal-Only Local MCP Adapter (JSON-RPC 2.0 stdio) for gift-waymark."""

from __future__ import annotations

import json
import sys
import uuid
from datetime import datetime, timezone
from typing import Any, TextIO

from .clues import ClueNotebookStore, lint_clue
from .demo_data import REFERENCE_DATE
from .models import (
    BoundaryViolationError,
    ClueEntry,
    CluePolarity,
    EpistemicTier,
    GiftOutcome,
    StereotypeViolationError,
    TrackType,
    ensure_int_cents,
)
from .planner import evaluate_gift_plan, record_retrospective
from .risk import check_confirm_before_surprise

MCP_TOOLS: list[dict[str, Any]] = [
    {
        "name": "get_recipient_dossier",
        "description": "Read-only: inspect a recipient profile, graded epistemic clues, shared memory anchors, and past gifts.",
        "risk_level": "safe",
        "inputSchema": {
            "type": "object",
            "properties": {"recipient_id": {"type": "string"}},
            "required": ["recipient_id"],
        },
    },
    {
        "name": "evaluate_gift_plan",
        "description": "Read-only: run the evidence-gated 3-track planner (Generic / Custom / Experience) with budget ceiling, Confirm-Before-Surprise gates, anti-fabrication checklist, and grounded card draft.",
        "risk_level": "safe",
        "inputSchema": {
            "type": "object",
            "properties": {
                "recipient_id": {"type": "string"},
                "occasion_id": {"type": "string"},
                "budget_cap_cents": {"type": "integer"},
                "days_until_occasion": {"type": "integer"},
            },
            "required": ["recipient_id"],
        },
    },
    {
        "name": "check_confirm_before_surprise",
        "description": "Read-only: evaluate a category against known clues via the deterministic Confirm-Before-Surprise risk matrix.",
        "risk_level": "safe",
        "inputSchema": {
            "type": "object",
            "properties": {
                "category": {"type": "string"},
                "recipient_id": {"type": "string"},
            },
            "required": ["category", "recipient_id"],
        },
    },
    {
        "name": "draft_clarifying_questions",
        "description": "Read-only: return only targeted gap questions that actually change a gifting branch decision (never an invasive form).",
        "risk_level": "safe",
        "inputSchema": {
            "type": "object",
            "properties": {"recipient_id": {"type": "string"}},
            "required": ["recipient_id"],
        },
    },
    {
        "name": "lint_clue_text",
        "description": "Read-only: run the Anti-Stereotype Lint against gender, zodiac, job-title, or price-proxy heuristics.",
        "risk_level": "safe",
        "inputSchema": {
            "type": "object",
            "properties": {
                "statement": {"type": "string"},
                "epistemic_tier": {"type": "string"},
                "source_context": {"type": "string"},
                "explicit_personal_motif": {"type": "boolean"},
            },
            "required": ["statement"],
        },
    },
    {
        "name": "propose_clue_from_chat",
        "description": "Proposal-only: stage a clue inferred from conversation as PENDING_HUMAN_CONFIRMATION. Agent inferences are clamped to UnverifiedGuess or MentionedWish and checked by Anti-Stereotype Lint.",
        "risk_level": "proposal_only",
        "inputSchema": {
            "type": "object",
            "properties": {
                "recipient_id": {"type": "string"},
                "category": {"type": "string"},
                "statement": {"type": "string"},
                "suggested_tier": {"type": "string"},
                "source_context": {"type": "string"},
                "proposer_id": {"type": "string"},
            },
            "required": ["recipient_id", "category", "statement", "source_context"],
        },
    },
    {
        "name": "propose_retrospective_entry",
        "description": "Proposal-only: stage a post-gift retrospective record awaiting human confirmation.",
        "risk_level": "proposal_only",
        "inputSchema": {
            "type": "object",
            "properties": {
                "recipient_id": {"type": "string"},
                "occasion": {"type": "string"},
                "track": {"type": "string"},
                "category": {"type": "string"},
                "title": {"type": "string"},
                "cost_cents": {"type": "integer"},
                "outcome": {"type": "string"},
                "what_landed": {"type": "string"},
                "adjust_next_time": {"type": "string"},
                "how_to_celebrate_next": {"type": "string"},
                "proposer_id": {"type": "string"},
            },
            "required": ["recipient_id", "title", "outcome", "what_landed", "adjust_next_time"],
        },
    },
]


class ProposalSurface:
    """Scoped read + proposal-only agent surface enforcing human confirmation."""

    def __init__(self, store: ClueNotebookStore) -> None:
        self.store = store

    def get_recipient_dossier(self, recipient_id: str) -> dict[str, Any]:
        return self.store.export_recipient_dossier(recipient_id)

    def evaluate_gift_plan(
        self,
        recipient_id: str,
        *,
        occasion_id: str | None = None,
        budget_cap_cents: int | None = None,
        days_until_occasion: int | None = None,
    ) -> dict[str, Any]:
        return evaluate_gift_plan(
            self.store,
            recipient_id,
            occasion_id=occasion_id,
            budget_cap_cents=budget_cap_cents,
            days_until_occasion=days_until_occasion,
        )

    def check_confirm_before_surprise(self, category: str, recipient_id: str) -> dict[str, Any]:
        recipient = self.store.get_recipient(recipient_id)
        clues = self.store.list_clues(recipient_id)
        memories = self.store.list_shared_memories(recipient_id)
        occasions = self.store.list_occasions(recipient_id)
        past = self.store.list_past_gifts(recipient_id)
        return check_confirm_before_surprise(
            category,
            clues,
            recipient=recipient,
            shared_memories=memories,
            occasion=occasions[0] if occasions else None,
            past_gifts=past,
            reference_date=REFERENCE_DATE,
        ).to_dict()

    def draft_clarifying_questions(self, recipient_id: str) -> dict[str, Any]:
        plan = self.evaluate_gift_plan(recipient_id)
        return {
            "recipient_id": recipient_id,
            "clarifying_questions": plan["clarifying_questions"],
            "note": "Only targeted questions that change a branch decision are included.",
        }

    def lint_clue_text(
        self,
        statement: str,
        *,
        epistemic_tier: str = EpistemicTier.UNVERIFIED_GUESS.value,
        source_context: str = "",
        explicit_personal_motif: bool = False,
    ) -> dict[str, Any]:
        tier = EpistemicTier(epistemic_tier)
        return lint_clue(
            statement,
            epistemic_tier=tier,
            source_context=source_context,
            explicit_personal_motif=explicit_personal_motif,
        ).to_dict()

    def propose_clue_from_chat(
        self,
        *,
        recipient_id: str,
        category: str,
        statement: str,
        source_context: str,
        suggested_tier: str = EpistemicTier.UNVERIFIED_GUESS.value,
        proposer_id: str = "agent:chat-extractor",
    ) -> dict[str, Any]:
        # Verify recipient exists first
        self.store.get_recipient(recipient_id)

        # Anti-Stereotype Lint runs before staging any proposal
        requested_tier = EpistemicTier(suggested_tier)
        lint_res = lint_clue(
            statement,
            epistemic_tier=requested_tier,
            source_context=source_context,
        )
        if lint_res.blocked:
            raise StereotypeViolationError("; ".join(lint_res.reasons))

        # Agents NEVER auto-promote inferred clues to ConfirmedLiked or HardConstraint
        clamped_tier = (
            EpistemicTier.MENTIONED_WISH
            if requested_tier == EpistemicTier.MENTIONED_WISH
            else EpistemicTier.UNVERIFIED_GUESS
        )

        proposal_id = f"PROP-{uuid.uuid4().hex[:10].upper()}"
        created_at = datetime.now(timezone.utc).isoformat()
        payload = {
            "clue_id": f"C-PROP-{uuid.uuid4().hex[:6].upper()}",
            "recipient_id": recipient_id,
            "category": category,
            "statement": statement,
            "polarity": CluePolarity.LIKES.value,
            "requested_tier": requested_tier.value,
            "clamped_tier": clamped_tier.value,
            "source_context": source_context,
            "observed_at": REFERENCE_DATE,
            "exact_spec_verified": False,
        }
        self.store.save_proposal(
            proposal_id=proposal_id,
            proposal_type="propose_clue",
            recipient_id=recipient_id,
            proposer_id=proposer_id,
            status="PENDING_HUMAN_CONFIRMATION",
            payload=payload,
            created_at=created_at,
        )
        return self.store.get_proposal(proposal_id)

    def propose_retrospective_entry(
        self,
        *,
        recipient_id: str,
        title: str,
        outcome: str,
        what_landed: str,
        adjust_next_time: str,
        occasion: str = "Recent Gift",
        track: str = TrackType.GENERIC.value,
        category: str = "everyday_utility_low_risk",
        cost_cents: int = 0,
        how_to_celebrate_next: str = "Keep flexible",
        proposer_id: str = "agent:retro-assistant",
    ) -> dict[str, Any]:
        self.store.get_recipient(recipient_id)
        ensure_int_cents(cost_cents, "cost_cents")
        # Validate enum values
        _ = GiftOutcome(outcome)
        _ = TrackType(track)

        proposal_id = f"PROP-{uuid.uuid4().hex[:10].upper()}"
        created_at = datetime.now(timezone.utc).isoformat()
        payload = {
            "record_id": f"PG-PROP-{uuid.uuid4().hex[:6].upper()}",
            "recipient_id": recipient_id,
            "given_date": REFERENCE_DATE,
            "occasion": occasion,
            "track": track,
            "category": category,
            "title": title,
            "cost_cents": cost_cents,
            "outcome": outcome,
            "what_landed": what_landed,
            "adjust_next_time": adjust_next_time,
            "how_to_celebrate_next": how_to_celebrate_next,
        }
        self.store.save_proposal(
            proposal_id=proposal_id,
            proposal_type="propose_retro",
            recipient_id=recipient_id,
            proposer_id=proposer_id,
            status="PENDING_HUMAN_CONFIRMATION",
            payload=payload,
            created_at=created_at,
        )
        return self.store.get_proposal(proposal_id)

    def approve_proposal(
        self,
        proposal_id: str,
        *,
        approver_id: str,
        promote_to_tier: EpistemicTier | None = None,
        exact_spec_verified: bool = False,
    ) -> dict[str, Any]:
        prop = self.store.get_proposal(proposal_id)
        if prop["status"] != "PENDING_HUMAN_CONFIRMATION":
            raise BoundaryViolationError(
                f"Proposal {proposal_id} is already finalized ({prop['status']})."
            )
        if not approver_id.strip() or approver_id == prop["proposer_id"] or approver_id.startswith("agent:"):
            raise BoundaryViolationError(
                "Four-eyes human confirmation requires a distinct non-agent approver_id."
            )

        payload = prop["payload"]
        decided_at = datetime.now(timezone.utc).isoformat()
        if prop["proposal_type"] == "propose_clue":
            final_tier = promote_to_tier or EpistemicTier(payload["clamped_tier"])
            clue = ClueEntry(
                id=payload["clue_id"],
                recipient_id=payload["recipient_id"],
                category=payload["category"],
                statement=payload["statement"],
                polarity=CluePolarity(payload["polarity"]),
                epistemic_tier=final_tier,
                source_context=payload["source_context"],
                observed_at=payload["observed_at"],
                exact_spec_verified=exact_spec_verified,
            )
            saved = self.store.add_clue(clue, strict_lint=True).to_dict()
            self.store.update_proposal_status(
                proposal_id, status="APPROVED", approver_id=approver_id, decided_at=decided_at
            )
            return {"proposal": self.store.get_proposal(proposal_id), "committed": saved}

        if prop["proposal_type"] == "propose_retro":
            committed = record_retrospective(
                self.store,
                record_id=payload["record_id"],
                recipient_id=payload["recipient_id"],
                given_date=payload["given_date"],
                occasion=payload["occasion"],
                track=TrackType(payload["track"]),
                category=payload["category"],
                title=payload["title"],
                cost_cents=payload["cost_cents"],
                outcome=GiftOutcome(payload["outcome"]),
                what_landed=payload["what_landed"],
                adjust_next_time=payload["adjust_next_time"],
                how_to_celebrate_next=payload["how_to_celebrate_next"],
            )
            self.store.update_proposal_status(
                proposal_id, status="APPROVED", approver_id=approver_id, decided_at=decided_at
            )
            return {"proposal": self.store.get_proposal(proposal_id), "committed": committed}

        raise BoundaryViolationError(f"Unsupported proposal_type: {prop['proposal_type']}")


class WaymarkMCPServer:
    """Zero-dependency JSON-RPC 2.0 stdio MCP server exposing Read + Proposal-Only tools."""

    def __init__(self, store: ClueNotebookStore) -> None:
        self.surface = ProposalSurface(store)

    def handle_request(self, req: dict[str, Any]) -> dict[str, Any] | None:
        method = req.get("method")
        req_id = req.get("id")
        params = req.get("params") or {}

        if method == "notifications/initialized":
            return None

        try:
            if method == "initialize":
                result: Any = {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "gift-waymark-mcp", "version": "1.0.0"},
                }
            elif method == "tools/list":
                result = {"tools": MCP_TOOLS}
            elif method == "tools/call":
                tool_name = str(params.get("name", ""))
                args = dict(params.get("arguments") or {})
                payload = self._dispatch_tool(tool_name, args)
                result = {
                    "content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}],
                    "isError": False,
                }
            else:
                result = {}
            if req_id is None:
                return None
            return {"jsonrpc": "2.0", "id": req_id, "result": result}
        except Exception as exc:  # noqa: BLE001
            if req_id is None:
                return None
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32000, "message": str(exc)},
            }

    def _dispatch_tool(self, tool_name: str, args: dict[str, Any]) -> Any:
        if tool_name == "get_recipient_dossier":
            return self.surface.get_recipient_dossier(str(args["recipient_id"]))
        if tool_name == "evaluate_gift_plan":
            return self.surface.evaluate_gift_plan(
                str(args["recipient_id"]),
                occasion_id=args.get("occasion_id"),
                budget_cap_cents=args.get("budget_cap_cents"),
                days_until_occasion=args.get("days_until_occasion"),
            )
        if tool_name == "check_confirm_before_surprise":
            return self.surface.check_confirm_before_surprise(
                str(args["category"]),
                str(args["recipient_id"]),
            )
        if tool_name == "draft_clarifying_questions":
            return self.surface.draft_clarifying_questions(str(args["recipient_id"]))
        if tool_name == "lint_clue_text":
            return self.surface.lint_clue_text(
                str(args["statement"]),
                epistemic_tier=str(args.get("epistemic_tier", EpistemicTier.UNVERIFIED_GUESS.value)),
                source_context=str(args.get("source_context", "")),
                explicit_personal_motif=bool(args.get("explicit_personal_motif", False)),
            )
        if tool_name == "propose_clue_from_chat":
            return self.surface.propose_clue_from_chat(
                recipient_id=str(args["recipient_id"]),
                category=str(args["category"]),
                statement=str(args["statement"]),
                source_context=str(args["source_context"]),
                suggested_tier=str(args.get("suggested_tier", EpistemicTier.UNVERIFIED_GUESS.value)),
                proposer_id=str(args.get("proposer_id", "agent:chat-extractor")),
            )
        if tool_name == "propose_retrospective_entry":
            return self.surface.propose_retrospective_entry(
                recipient_id=str(args["recipient_id"]),
                title=str(args["title"]),
                outcome=str(args["outcome"]),
                what_landed=str(args["what_landed"]),
                adjust_next_time=str(args["adjust_next_time"]),
                occasion=str(args.get("occasion", "Recent Gift")),
                track=str(args.get("track", TrackType.GENERIC.value)),
                category=str(args.get("category", "everyday_utility_low_risk")),
                cost_cents=int(args.get("cost_cents", 0)),
                how_to_celebrate_next=str(args.get("how_to_celebrate_next", "Keep flexible")),
                proposer_id=str(args.get("proposer_id", "agent:retro-assistant")),
            )
        raise ValueError(f"Unknown or unsupported tool: {tool_name}")

    def serve_stdio(self, stdin: TextIO = sys.stdin, stdout: TextIO = sys.stdout) -> None:
        for line in stdin:
            raw = line.strip()
            if not raw:
                continue
            req = json.loads(raw)
            resp = self.handle_request(req)
            if resp is not None:
                stdout.write(json.dumps(resp, ensure_ascii=False) + "\n")
                stdout.flush()
