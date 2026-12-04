from datetime import date
import json
import os
import re
from typing import Any, Dict, List
import urllib.error
import urllib.request

GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b"
PRIORITY_RANK = {"Critical": 4, "High": 3, "Medium": 2, "Low": 1}
DONE_PATTERN = re.compile(r"\b(done|complete|completed|shipped|signed\s*off|closed)\b", re.I)


def is_done_list_title(title: str) -> bool:
    return bool(DONE_PATTERN.search(title or ""))


def build_board_snapshot(state: Dict[str, Any], board_id: str) -> Dict[str, Any]:
    board = next((b for b in state.get("boards", []) if b["id"] == board_id), None)
    if not board:
        return {}

    today_str = date.today().isoformat()
    lists_map = state.get("lists", {})
    cards_map = state.get("cards", {})
    columns = []

    for list_id in board.get("listIds", []):
        lst = lists_map.get(list_id)
        if not lst:
            continue
        is_done = is_done_list_title(lst["title"])
        col_cards = []
        for card_id in lst.get("cardIds", []):
            card = cards_map.get(card_id)
            if not card:
                continue
            checklist = card.get("checklist", [])
            due = card.get("dueDate", "")
            col_cards.append(
                {
                    "id": card["id"],
                    "title": card["title"],
                    "priority": card.get("priority", "Medium"),
                    "tags": card.get("tags", []),
                    "dueDate": due,
                    "overdue": bool(due and not is_done and due < today_str),
                    "checklist": {
                        "total": len(checklist),
                        "completed": sum(1 for item in checklist if item.get("done")),
                    },
                }
            )
        columns.append(
            {
                "id": lst["id"],
                "title": lst["title"],
                "isDoneColumn": is_done,
                "cards": col_cards,
            }
        )

    return {
        "boardId": board["id"],
        "boardTitle": board["title"],
        "description": board.get("description", ""),
        "today": today_str,
        "columns": columns,
    }


def analyze_board_locally(snapshot: Dict[str, Any]) -> Dict[str, Any]:
    columns = snapshot.get("columns", [])
    all_items: List[Dict[str, Any]] = []
    col_stats = []

    for col in columns:
        cards = col.get("cards", [])
        is_done = bool(col.get("isDoneColumn"))
        for card in cards:
            all_items.append({**card, "columnTitle": col["title"], "isDone": is_done})
        col_stats.append({"title": col["title"], "count": len(cards), "isDoneColumn": is_done})

    total_cards = len(all_items)
    done_cards = sum(1 for item in all_items if item["isDone"])
    active_items = [item for item in all_items if not item["isDone"]]
    active_cards = len(active_items)
    completion_rate = round((done_cards / total_cards) * 100) if total_cards else 0

    overdue_items = [item for item in active_items if item.get("overdue")]
    crit_high_active = [
        item for item in active_items if item.get("priority") in ("Critical", "High")
    ]
    overloaded = [
        c
        for c in col_stats
        if not c["isDoneColumn"]
        and (c["count"] >= 4 or (active_cards >= 3 and c["count"] / active_cards > 0.45))
    ]

    executive_pulse = []
    if total_cards == 0:
        executive_pulse.append(
            f'"{snapshot.get("boardTitle", "Board")}" currently has 0 cards across {len(columns)} list(s).'
        )
    else:
        executive_pulse.append(
            f"Completion stands at {completion_rate}% ({done_cards} of {total_cards} tasks done), "
            f"with {active_cards} active item(s) remaining."
        )
        breakdown = " · ".join(f"{c['title']}: {c['count']}" for c in col_stats)
        executive_pulse.append(f"Workload distribution — {breakdown}.")

    bottlenecks_and_risks = []
    if overdue_items:
        sample = "; ".join(
            f'"{c["title"]}" ({c["columnTitle"]}, due {c["dueDate"]})'
            for c in overdue_items[:3]
        )
        bottlenecks_and_risks.append(
            f"{len(overdue_items)} overdue active task(s) require immediate triage: {sample}."
        )
    if crit_high_active:
        sorted_ch = sorted(
            crit_high_active,
            key=lambda c: PRIORITY_RANK.get(c.get("priority", "Medium"), 0),
            reverse=True,
        )
        crit_cnt = sum(1 for c in crit_high_active if c.get("priority") == "Critical")
        high_cnt = sum(1 for c in crit_high_active if c.get("priority") == "High")
        sample = ", ".join(
            f'"{c["title"]}" [{c["priority"]} in {c["columnTitle"]}]'
            for c in sorted_ch[:2]
        )
        bottlenecks_and_risks.append(
            f"{len(crit_high_active)} high-urgency item(s) still open "
            f"({crit_cnt} Critical, {high_cnt} High), led by {sample}."
        )
    if overloaded:
        names = ", ".join(f"{c['title']} ({c['count']})" for c in overloaded)
        bottlenecks_and_risks.append(
            f"WIP concentration detected in {names}; review capacity or unblock downstream handoffs."
        )
    if not bottlenecks_and_risks:
        bottlenecks_and_risks.append(
            "No overdue tasks, stalled critical items, or overloaded columns detected."
        )

    scored_active = sorted(
        active_items,
        key=lambda item: (
            (100 if item.get("overdue") else 0)
            + PRIORITY_RANK.get(item.get("priority", "Medium"), 0) * 15
            + (10 if re.search(r"qa|verif|review", item["columnTitle"], re.I) else 0)
        ),
        reverse=True,
    )

    recommended_next_actions = []
    for idx, item in enumerate(scored_active[:3], start=1):
        reasons = []
        if item.get("overdue"):
            reasons.append(f"overdue since {item['dueDate']}")
        if item.get("priority") in ("Critical", "High"):
            reasons.append(f"{item['priority']} priority")
        chk = item.get("checklist") or {}
        if chk.get("total", 0) > 0:
            reasons.append(f"{chk.get('completed', 0)}/{chk['total']} subtasks done")
        reason_text = f" ({', '.join(reasons)})" if reasons else ""
        recommended_next_actions.append(
            f'#{idx}: Advance "{item["title"]}" from {item["columnTitle"]}{reason_text}.'
        )
    if not recommended_next_actions:
        recommended_next_actions.append(
            "All tracked tasks are complete — plan the next engineering milestone."
        )

    return {
        "source": "local",
        "metrics": {
            "totalCards": total_cards,
            "doneCards": done_cards,
            "activeCards": active_cards,
            "completionRate": completion_rate,
            "overdueCount": len(overdue_items),
            "criticalHighActive": len(crit_high_active),
        },
        "executivePulse": executive_pulse,
        "bottlenecksAndRisks": bottlenecks_and_risks,
        "recommendedNextActions": recommended_next_actions,
    }


def summarize_with_groq_or_fallback(snapshot: Dict[str, Any]) -> Dict[str, Any]:
    local_result = analyze_board_locally(snapshot)
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key:
        return {**local_result, "fallback": True}

    model = os.environ.get("GROQ_MODEL", "").strip() or DEFAULT_GROQ_MODEL
    prompt = "\n".join(
        [
            "You are an engineering lead summarizing a sprint board for a concise technical standup.",
            "Analyze the JSON board snapshot below and return a JSON object with exactly three string arrays:",
            '- "executivePulse": 2-3 concise bullets covering completion rate and active workload across columns.',
            '- "bottlenecksAndRisks": 2-3 concise bullets identifying overloaded columns, Critical/High items stuck, and overdue tasks.',
            '- "recommendedNextActions": 2-3 concrete, prioritized next engineering actions.',
            "Every array element must be a plain string (not an object). Keep each bullet crisp (max 28 words) and grounded strictly in the provided snapshot.",
            "",
            "Board Snapshot JSON:",
            json.dumps(snapshot),
        ]
    )

    payload = json.dumps(
        {
            "model": model,
            "temperature": 0.25,
            "response_format": {"type": "json_object"},
            "messages": [
                {
                    "role": "system",
                    "content": "Always respond with valid JSON matching the requested schema.",
                },
                {"role": "user", "content": prompt},
            ],
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        GROQ_ENDPOINT,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "AtomBoard/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        raw_text = data["choices"][0]["message"]["content"]
        parsed = json.loads(raw_text)
        keys = ("executivePulse", "bottlenecksAndRisks", "recommendedNextActions")
        if all(
            isinstance(parsed.get(k), list)
            and len(parsed[k]) > 0
            and all(isinstance(item, str) for item in parsed[k])
            for k in keys
        ):
            return {
                **local_result,
                "source": "groq",
                "model": model,
                "fallback": False,
                "executivePulse": parsed["executivePulse"],
                "bottlenecksAndRisks": parsed["bottlenecksAndRisks"],
                "recommendedNextActions": parsed["recommendedNextActions"],
            }
    except Exception:
        pass

    return {**local_result, "fallback": True}
