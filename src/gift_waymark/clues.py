"""Typed person-first clue & shared-memory notebook with anti-stereotype lint and SQLite store."""

from __future__ import annotations

import json
import re
import sqlite3
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path
from typing import Any

from .models import (
    ClueEntry,
    CluePolarity,
    DisplayConsent,
    EpistemicTier,
    GiftOutcome,
    OccasionContext,
    PastGiftRecord,
    RecipientProfile,
    SharedMemoryAnchor,
    StereotypeViolationError,
    TrackType,
)

EPISTEMIC_AUTHORITY: dict[EpistemicTier, dict[str, Any]] = {
    EpistemicTier.HARD_CONSTRAINT: {
        "rank": 5,
        "label": "Hard Constraint (Veto / Safety)",
        "can_authorize_buy": False,
        "is_veto": True,
        "summary": "Allergies, dietary rules, workplace caps, sizing/clutter boundaries.",
    },
    EpistemicTier.CONFIRMED_LIKED: {
        "rank": 4,
        "label": "Confirmed Liked / Requested",
        "can_authorize_buy": True,
        "is_veto": False,
        "summary": "Recipient explicitly confirmed liking or wanting this item/spec.",
    },
    EpistemicTier.OBSERVED_IN_USE: {
        "rank": 3,
        "label": "Observed Repeatedly in Use",
        "can_authorize_buy": True,
        "is_veto": False,
        "summary": "Demonstrably worn/used repeatedly; replacement need may still need a check.",
    },
    EpistemicTier.MENTIONED_WISH: {
        "rank": 2,
        "label": "Casually Mentioned / Co-Browsed",
        "can_authorize_buy": False,
        "is_veto": False,
        "summary": "Mentioned or admired together; does not authorize blind high-risk specs.",
    },
    EpistemicTier.UNVERIFIED_GUESS: {
        "rank": 0,
        "label": "Unverified Guess (Open Gap)",
        "can_authorize_buy": False,
        "is_veto": False,
        "summary": "Giver conjecture; treated as an open gap requiring confirmation.",
    },
}

_ZODIAC_PATTERN = re.compile(
    r"(?:\b(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|"
    r"capricorn|aquarius|pisces|zodiac|horoscope|astrology|birth\s+animal)\b|"
    r"白羊座?|金牛座?|双子座?|巨蟹座?|狮子座?|处女座?|天秤座?|天蝎座?|射手座?|"
    r"摩羯座?|水瓶座?|双鱼座?|星座|生肖|属相)",
    re.IGNORECASE,
)

_GENDER_PATTERN = re.compile(
    r"(?:\b(?:female|male|woman|women|man|men|girl|girls|boy|boys|"
    r"for\s+her|for\s+him|ladies|gentlemen|girlfriend\s+type|boyfriend\s+type)\b|"
    r"女生|男生|女性|男性|直男|女神|送女生|送男生)",
    re.IGNORECASE,
)

_JOB_STEREOTYPE_PATTERN = re.compile(
    r"(?:\b(?:software\s+engineer|staff\s+engineer|engineer|programmer|developer|"
    r"coder|designer|product\s+manager|tech\s+lead|executive|boss|doctor|nurse|"
    r"lawyer|accountant|teacher|consultant)\b|"
    r"程序员|工程师|设计师|产品经理|技术负责人|老板|医生|护士|律师)",
    re.IGNORECASE,
)

_CAUSAL_INFERENCE_PATTERN = re.compile(
    r"(?:\b(?:because|since|therefore|so\s+buy|so\s+get|typical|must\s+like|"
    r"probably\s+likes|assumed|guessed|for\s+a)\b|->|=>|因为|所以|适合|肯定喜欢|猜)",
    re.IGNORECASE,
)

_PRICE_PROXY_PATTERN = re.compile(
    r"(?:\b(?:more\s+expensive|expensive\s+means|price\s+equals|buy\s+luxury|"
    r"luxury\s+proves|at\s+least\s+\$?\d+\s+to\s+show)\b|"
    r"买贵的|贵就代表用心|越贵越好|价格代表心意)",
    re.IGNORECASE,
)

_SPECULATIVE_ZODIAC_ATTR_PATTERN = re.compile(
    r"(?:\b(?:scent|perfume|fragrance|candle|shade|personality|vibe|aura|color\s+for)\b|"
    r"气味|香水|香薰|色号|性格)",
    re.IGNORECASE,
)


@dataclass(frozen=True, slots=True)
class StereotypeLintResult:
    passed: bool
    blocked: bool
    violation_codes: tuple[str, ...]
    reasons: tuple[str, ...]
    remediation: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "passed": self.passed,
            "blocked": self.blocked,
            "violation_codes": list(self.violation_codes),
            "reasons": list(self.reasons),
            "remediation": self.remediation,
        }


def lint_clue(
    statement: str,
    epistemic_tier: EpistemicTier = EpistemicTier.UNVERIFIED_GUESS,
    source_context: str = "",
    explicit_personal_motif: bool = False,
) -> StereotypeLintResult:
    """Detect and block demographic, gender, zodiac, job-title, or price-proxy heuristics."""
    combined = f"{statement} {source_context}".strip()
    codes: list[str] = []
    reasons: list[str] = []

    if _GENDER_PATTERN.search(combined):
        codes.append("STEREOTYPE_GENDER_PROXY")
        reasons.append(
            "Uses gender/demographic bucket (e.g. female/male/for her) instead of an individual habit or confirmed wish."
        )

    if _ZODIAC_PATTERN.search(combined):
        motif_exception_valid = (
            explicit_personal_motif
            and epistemic_tier in (EpistemicTier.CONFIRMED_LIKED, EpistemicTier.OBSERVED_IN_USE)
            and not _SPECULATIVE_ZODIAC_ATTR_PATTERN.search(combined)
            and not _CAUSAL_INFERENCE_PATTERN.search(combined)
        )
        if not motif_exception_valid:
            codes.append("STEREOTYPE_ZODIAC_PROXY")
            reasons.append(
                "Uses zodiac/astrology/birth-animal as a preference proxy. Zodiac motifs are allowed only when explicitly observed/confirmed as a personal collectible motif, never to guess scent, style, or personality."
            )

    if _JOB_STEREOTYPE_PATTERN.search(combined):
        is_explicit_constraint = epistemic_tier == EpistemicTier.HARD_CONSTRAINT
        looks_like_stereotype = (
            epistemic_tier in (EpistemicTier.UNVERIFIED_GUESS, EpistemicTier.MENTIONED_WISH)
            or bool(_CAUSAL_INFERENCE_PATTERN.search(combined))
            or len(statement.strip().split()) <= 5
        )
        if not is_explicit_constraint and looks_like_stereotype:
            codes.append("STEREOTYPE_JOB_TITLE_PROXY")
            reasons.append(
                "Infers gift taste from job title/role alone. Record an observed personal tool/habit (e.g. 'ObservedInUse: daily pour-over') instead of assuming from profession."
            )

    if _PRICE_PROXY_PATTERN.search(combined):
        codes.append("STEREOTYPE_PRICE_PROXY")
        reasons.append(
            "Treats higher price tag as a substitute for thoughtfulness ('买贵的不如买对的'). Set a comfortable budget cap first."
        )

    blocked = len(codes) > 0
    remediation = (
        "Replace demographic/stereotype proxy with a verified personal clue (ObservedInUse / ConfirmedLiked) or ask one low-pressure clarifying question."
        if blocked
        else "Passed: clue reflects individual evidence rather than demographic or price stereotyping."
    )
    return StereotypeLintResult(
        passed=not blocked,
        blocked=blocked,
        violation_codes=tuple(codes),
        reasons=tuple(reasons),
        remediation=remediation,
    )


def is_clue_expired(clue: ClueEntry, reference_date: str = "2026-12-14") -> bool:
    if not clue.expires_at:
        return False
    return date.fromisoformat(clue.expires_at) < date.fromisoformat(reference_date)


def check_display_consent(anchor: SharedMemoryAnchor, requires_public_display: bool) -> tuple[bool, str]:
    """Validate whether a shared memory anchor may be rendered as displayable keepsake."""
    if not requires_public_display:
        return True, "Private keepsake (card, letter, or folded ticket page) respects private_only boundaries."
    if anchor.display_consent == DisplayConsent.YES:
        return True, f"Display consent confirmed for memory {anchor.id}."
    if anchor.display_consent == DisplayConsent.PRIVATE_ONLY:
        return (
            False,
            f"Memory {anchor.id} is marked private_only — do not turn into a wall display or public portrait; keep inside a private card or small album.",
        )
    return (
        False,
        f"Display consent for memory {anchor.id} is unknown — confirm whether they want it displayed before fabricating a wall/portrait piece.",
    )


class ClueNotebookStore:
    """Zero-dependency SQLite-backed relationship clue and memory notebook."""

    def __init__(self, db_path: str | Path = ":memory:") -> None:
        self._conn = sqlite3.connect(str(db_path))
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        self._conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS recipients (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                relationship TEXT NOT NULL,
                lacks_nothing INTEGER NOT NULL DEFAULT 0,
                delivery_region TEXT NOT NULL DEFAULT 'US',
                workplace_policy_limit_cents INTEGER,
                workplace_policy_note TEXT,
                notes TEXT NOT NULL DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS clues (
                id TEXT PRIMARY KEY,
                recipient_id TEXT NOT NULL,
                category TEXT NOT NULL,
                statement TEXT NOT NULL,
                polarity TEXT NOT NULL,
                epistemic_tier TEXT NOT NULL,
                source_context TEXT NOT NULL,
                observed_at TEXT NOT NULL,
                expires_at TEXT,
                exact_spec_verified INTEGER NOT NULL DEFAULT 0,
                explicit_personal_motif INTEGER NOT NULL DEFAULT 0,
                lint_flagged INTEGER NOT NULL DEFAULT 0,
                lint_reasons_json TEXT NOT NULL DEFAULT '[]'
            );
            CREATE TABLE IF NOT EXISTS shared_memories (
                id TEXT PRIMARY KEY,
                recipient_id TEXT NOT NULL,
                event_date TEXT NOT NULL,
                place_or_artifact TEXT NOT NULL,
                summary TEXT NOT NULL,
                artifact_type TEXT NOT NULL,
                display_consent TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS occasions (
                id TEXT PRIMARY KEY,
                recipient_id TEXT NOT NULL,
                title TEXT NOT NULL,
                occasion_type TEXT NOT NULL,
                occasion_date TEXT NOT NULL,
                days_until_occasion INTEGER NOT NULL,
                budget_cap_cents INTEGER NOT NULL,
                currency TEXT NOT NULL DEFAULT 'USD',
                reference_date TEXT NOT NULL DEFAULT '2026-12-14'
            );
            CREATE TABLE IF NOT EXISTS past_gifts (
                id TEXT PRIMARY KEY,
                recipient_id TEXT NOT NULL,
                given_date TEXT NOT NULL,
                occasion TEXT NOT NULL,
                track TEXT NOT NULL,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                cost_cents INTEGER NOT NULL,
                outcome TEXT NOT NULL,
                retro_what_landed TEXT NOT NULL,
                retro_adjust_next_time TEXT NOT NULL,
                how_to_celebrate_next TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS proposals (
                proposal_id TEXT PRIMARY KEY,
                proposal_type TEXT NOT NULL,
                recipient_id TEXT NOT NULL,
                proposer_id TEXT NOT NULL,
                status TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                approver_id TEXT,
                decided_at TEXT
            );
            """
        )
        self._conn.commit()

    def close(self) -> None:
        self._conn.close()

    def upsert_recipient(self, profile: RecipientProfile) -> None:
        self._conn.execute(
            """
            INSERT INTO recipients (
                id, name, relationship, lacks_nothing, delivery_region,
                workplace_policy_limit_cents, workplace_policy_note, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=excluded.name,
                relationship=excluded.relationship,
                lacks_nothing=excluded.lacks_nothing,
                delivery_region=excluded.delivery_region,
                workplace_policy_limit_cents=excluded.workplace_policy_limit_cents,
                workplace_policy_note=excluded.workplace_policy_note,
                notes=excluded.notes
            """,
            (
                profile.id,
                profile.name,
                profile.relationship,
                int(profile.lacks_nothing),
                profile.delivery_region,
                profile.workplace_policy_limit_cents,
                profile.workplace_policy_note,
                profile.notes,
            ),
        )
        self._conn.commit()

    def add_clue(self, clue: ClueEntry, *, strict_lint: bool = True) -> ClueEntry:
        lint_res = lint_clue(
            clue.statement,
            epistemic_tier=clue.epistemic_tier,
            source_context=clue.source_context,
            explicit_personal_motif=clue.explicit_personal_motif,
        )
        if lint_res.blocked and strict_lint:
            raise StereotypeViolationError("; ".join(lint_res.reasons))

        stored = ClueEntry(
            id=clue.id,
            recipient_id=clue.recipient_id,
            category=clue.category,
            statement=clue.statement,
            polarity=clue.polarity,
            epistemic_tier=(
                EpistemicTier.UNVERIFIED_GUESS if lint_res.blocked else clue.epistemic_tier
            ),
            source_context=clue.source_context,
            observed_at=clue.observed_at,
            expires_at=clue.expires_at,
            exact_spec_verified=False if lint_res.blocked else clue.exact_spec_verified,
            explicit_personal_motif=clue.explicit_personal_motif,
            lint_flagged=lint_res.blocked or clue.lint_flagged,
            lint_reasons=lint_res.reasons if lint_res.blocked else clue.lint_reasons,
        )

        self._conn.execute(
            """
            INSERT OR REPLACE INTO clues (
                id, recipient_id, category, statement, polarity, epistemic_tier,
                source_context, observed_at, expires_at, exact_spec_verified,
                explicit_personal_motif, lint_flagged, lint_reasons_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                stored.id,
                stored.recipient_id,
                stored.category,
                stored.statement,
                stored.polarity.value,
                stored.epistemic_tier.value,
                stored.source_context,
                stored.observed_at,
                stored.expires_at,
                int(stored.exact_spec_verified),
                int(stored.explicit_personal_motif),
                int(stored.lint_flagged),
                json.dumps(list(stored.lint_reasons), ensure_ascii=False),
            ),
        )
        self._conn.commit()
        return stored

    def add_shared_memory(self, anchor: SharedMemoryAnchor) -> None:
        self._conn.execute(
            """
            INSERT OR REPLACE INTO shared_memories (
                id, recipient_id, event_date, place_or_artifact, summary,
                artifact_type, display_consent
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                anchor.id,
                anchor.recipient_id,
                anchor.event_date,
                anchor.place_or_artifact,
                anchor.summary,
                anchor.artifact_type,
                anchor.display_consent.value,
            ),
        )
        self._conn.commit()

    def add_occasion(self, occasion: OccasionContext) -> None:
        self._conn.execute(
            """
            INSERT OR REPLACE INTO occasions (
                id, recipient_id, title, occasion_type, occasion_date,
                days_until_occasion, budget_cap_cents, currency, reference_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                occasion.id,
                occasion.recipient_id,
                occasion.title,
                occasion.occasion_type,
                occasion.occasion_date,
                occasion.days_until_occasion,
                occasion.budget_cap_cents,
                occasion.currency,
                occasion.reference_date,
            ),
        )
        self._conn.commit()

    def add_past_gift(self, gift: PastGiftRecord) -> None:
        self._conn.execute(
            """
            INSERT OR REPLACE INTO past_gifts (
                id, recipient_id, given_date, occasion, track, category, title,
                cost_cents, outcome, retro_what_landed, retro_adjust_next_time,
                how_to_celebrate_next
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                gift.id,
                gift.recipient_id,
                gift.given_date,
                gift.occasion,
                gift.track.value,
                gift.category,
                gift.title,
                gift.cost_cents,
                gift.outcome.value,
                gift.retro_what_landed,
                gift.retro_adjust_next_time,
                gift.how_to_celebrate_next,
            ),
        )
        self._conn.commit()

    def get_recipient(self, recipient_id: str) -> RecipientProfile:
        row = self._conn.execute(
            "SELECT * FROM recipients WHERE id = ?", (recipient_id,)
        ).fetchone()
        if not row:
            raise KeyError(f"Unknown recipient_id: {recipient_id}")
        return RecipientProfile(
            id=row["id"],
            name=row["name"],
            relationship=row["relationship"],
            lacks_nothing=bool(row["lacks_nothing"]),
            delivery_region=row["delivery_region"],
            workplace_policy_limit_cents=row["workplace_policy_limit_cents"],
            workplace_policy_note=row["workplace_policy_note"],
            notes=row["notes"],
        )

    def list_recipients(self) -> list[RecipientProfile]:
        order = ["p_partner", "p_friend", "p_mentor", "p_mom", "p_colleague"]
        rows = self._conn.execute("SELECT id FROM recipients ORDER BY id").fetchall()
        ids = [r["id"] for r in rows]
        ids.sort(key=lambda rid: (order.index(rid) if rid in order else 99, rid))
        return [self.get_recipient(rid) for rid in ids]

    def list_clues(self, recipient_id: str | None = None) -> list[ClueEntry]:
        if recipient_id is None:
            rows = self._conn.execute("SELECT * FROM clues ORDER BY recipient_id, id").fetchall()
        else:
            rows = self._conn.execute(
                "SELECT * FROM clues WHERE recipient_id = ? ORDER BY id", (recipient_id,)
            ).fetchall()
        return [
            ClueEntry(
                id=r["id"],
                recipient_id=r["recipient_id"],
                category=r["category"],
                statement=r["statement"],
                polarity=CluePolarity(r["polarity"]),
                epistemic_tier=EpistemicTier(r["epistemic_tier"]),
                source_context=r["source_context"],
                observed_at=r["observed_at"],
                expires_at=r["expires_at"],
                exact_spec_verified=bool(r["exact_spec_verified"]),
                explicit_personal_motif=bool(r["explicit_personal_motif"]),
                lint_flagged=bool(r["lint_flagged"]),
                lint_reasons=tuple(json.loads(r["lint_reasons_json"])),
            )
            for r in rows
        ]

    def list_shared_memories(self, recipient_id: str | None = None) -> list[SharedMemoryAnchor]:
        if recipient_id is None:
            rows = self._conn.execute(
                "SELECT * FROM shared_memories ORDER BY recipient_id, event_date"
            ).fetchall()
        else:
            rows = self._conn.execute(
                "SELECT * FROM shared_memories WHERE recipient_id = ? ORDER BY event_date",
                (recipient_id,),
            ).fetchall()
        return [
            SharedMemoryAnchor(
                id=r["id"],
                recipient_id=r["recipient_id"],
                event_date=r["event_date"],
                place_or_artifact=r["place_or_artifact"],
                summary=r["summary"],
                artifact_type=r["artifact_type"],
                display_consent=DisplayConsent(r["display_consent"]),
            )
            for r in rows
        ]

    def list_occasions(self, recipient_id: str | None = None) -> list[OccasionContext]:
        if recipient_id is None:
            rows = self._conn.execute(
                "SELECT * FROM occasions ORDER BY days_until_occasion, id"
            ).fetchall()
        else:
            rows = self._conn.execute(
                "SELECT * FROM occasions WHERE recipient_id = ? ORDER BY days_until_occasion, id",
                (recipient_id,),
            ).fetchall()
        return [
            OccasionContext(
                id=r["id"],
                recipient_id=r["recipient_id"],
                title=r["title"],
                occasion_type=r["occasion_type"],
                occasion_date=r["occasion_date"],
                days_until_occasion=r["days_until_occasion"],
                budget_cap_cents=r["budget_cap_cents"],
                currency=r["currency"],
                reference_date=r["reference_date"],
            )
            for r in rows
        ]

    def list_past_gifts(self, recipient_id: str | None = None) -> list[PastGiftRecord]:
        if recipient_id is None:
            rows = self._conn.execute(
                "SELECT * FROM past_gifts ORDER BY given_date DESC, id"
            ).fetchall()
        else:
            rows = self._conn.execute(
                "SELECT * FROM past_gifts WHERE recipient_id = ? ORDER BY given_date DESC, id",
                (recipient_id,),
            ).fetchall()
        return [
            PastGiftRecord(
                id=r["id"],
                recipient_id=r["recipient_id"],
                given_date=r["given_date"],
                occasion=r["occasion"],
                track=TrackType(r["track"]),
                category=r["category"],
                title=r["title"],
                cost_cents=r["cost_cents"],
                outcome=GiftOutcome(r["outcome"]),
                retro_what_landed=r["retro_what_landed"],
                retro_adjust_next_time=r["retro_adjust_next_time"],
                how_to_celebrate_next=r["how_to_celebrate_next"],
            )
            for r in rows
        ]

    def save_proposal(
        self,
        *,
        proposal_id: str,
        proposal_type: str,
        recipient_id: str,
        proposer_id: str,
        status: str,
        payload: dict[str, Any],
        created_at: str,
    ) -> None:
        self._conn.execute(
            """
            INSERT OR REPLACE INTO proposals (
                proposal_id, proposal_type, recipient_id, proposer_id, status,
                payload_json, created_at, approver_id, decided_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL)
            """,
            (
                proposal_id,
                proposal_type,
                recipient_id,
                proposer_id,
                status,
                json.dumps(payload, ensure_ascii=False),
                created_at,
            ),
        )
        self._conn.commit()

    def get_proposal(self, proposal_id: str) -> dict[str, Any]:
        row = self._conn.execute(
            "SELECT * FROM proposals WHERE proposal_id = ?", (proposal_id,)
        ).fetchone()
        if not row:
            raise KeyError(f"Unknown proposal_id: {proposal_id}")
        return {
            "proposal_id": row["proposal_id"],
            "proposal_type": row["proposal_type"],
            "recipient_id": row["recipient_id"],
            "proposer_id": row["proposer_id"],
            "status": row["status"],
            "payload": json.loads(row["payload_json"]),
            "created_at": row["created_at"],
            "approver_id": row["approver_id"],
            "decided_at": row["decided_at"],
        }

    def update_proposal_status(
        self, proposal_id: str, *, status: str, approver_id: str, decided_at: str
    ) -> None:
        self._conn.execute(
            """
            UPDATE proposals
            SET status = ?, approver_id = ?, decided_at = ?
            WHERE proposal_id = ?
            """,
            (status, approver_id, decided_at, proposal_id),
        )
        self._conn.commit()

    def list_proposals(self) -> list[dict[str, Any]]:
        rows = self._conn.execute("SELECT proposal_id FROM proposals ORDER BY created_at DESC").fetchall()
        return [self.get_proposal(r["proposal_id"]) for r in rows]

    def export_recipient_dossier(self, recipient_id: str) -> dict[str, Any]:
        profile = self.get_recipient(recipient_id)
        clues = self.list_clues(recipient_id)
        memories = self.list_shared_memories(recipient_id)
        occasions = self.list_occasions(recipient_id)
        past = self.list_past_gifts(recipient_id)
        return {
            "recipient": profile.to_dict(),
            "clues": [c.to_dict() for c in clues],
            "shared_memories": [m.to_dict() for m in memories],
            "occasions": [o.to_dict() for o in occasions],
            "past_gifts": [g.to_dict() for g in past],
            "epistemic_summary": {
                tier.value: sum(1 for c in clues if c.epistemic_tier == tier)
                for tier in EpistemicTier
            },
            "lint_flagged_count": sum(1 for c in clues if c.lint_flagged),
        }
