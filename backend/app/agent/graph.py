import json
from typing import Dict, Any, List, Tuple, Optional
from langchain_groq import ChatGroq
from langchain.agents import create_agent
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.checkpoint.memory import InMemorySaver
from app.core.config import get_settings
from app.agent.prompts import system_prompt
from app.agent import tools as agent_tools

settings = get_settings()
memory = InMemorySaver()

_agent = None

TIER_PRICES = {
    "free": 0,
    "budget": 1499,
    "moderate": 3999,
    "luxury": 12999,
}


def _resolve_image(item: Dict[str, Any]) -> str:
    """Resolve a real image from package coverImage or local /public assets."""
    if item.get("coverImage"):
        return item["coverImage"]

    text = f"{item.get('id', '')} {item.get('title', '')} {item.get('name', '')} {item.get('country', '')} {item.get('city', '')}".lower()
    mapping = [
        (["burj khalifa", "burj-khalifa"], "/Home/destinations/dubai_burj_khalifa.webp"),
        (["burj al arab", "burj-al-arab"], "/Home/destinations/dubai_burj_al_arab.webp"),
        (["desert", "safari", "dune"], "/Home/destinations/dubai_desert_safari.webp"),
        (["future", "museum"], "/Home/destinations/dubai_future_museum.webp"),
        (["frame"], "/Home/destinations/dubai_frame.webp"),
        (["aquarium", "underwater"], "/Home/destinations/dubai_aquarium.webp"),
        (["deep dive", "dive"], "/Home/destinations/dubai_deep_dive.webp"),
        (["miracle garden"], "/Home/destinations/dubai_miracle_garden.webp"),
        (["global village"], "/Home/destinations/dubai_global_village.webp"),
        (["bali", "indonesia"], "/Home/destinations/bali.webp"),
        (["swiss", "switzerland", "alps"], "/Home/destinations/switzerland.webp"),
        (["santorini", "greece"], "/Home/destinations/santorini.webp"),
        (["italy", "rome", "venice"], "/Home/destinations/italy.webp"),
        (["maldives"], "/Home/hero/maldives.webp"),
        (["paris", "eiffel", "france"], "/Home/hero/paris.webp"),
        (["japan", "tokyo", "fuji"], "/Home/hero/japan.webp"),
        (["india", "taj", "meenakshi", "varanasi", "kerala", "jaipur"], "/contact as/india.webp"),
        (["london", "uk"], "/contact as/london.webp"),
        (["singapore"], "/contact as/singapore.webp"),
        (["dubai", "uae"], "/Home/destinations/dubai_adventures.webp"),
    ]
    for keywords, path in mapping:
        if any(k in text for k in keywords):
            return path
    return "/Home/destinations/dubai_adventures.webp"


def get_agent():
    """Lazily build and cache the LangGraph ReAct agent."""
    global _agent
    if _agent is None:
        primary_llm = ChatGroq(
            model=settings.MODEL_NAME,
            api_key=settings.GROQ_API_KEY,
            temperature=0.2,
            max_retries=0,
        )
        fallback_1 = ChatGroq(
            model="openai/gpt-oss-120b",
            api_key=settings.GROQ_API_KEY,
            temperature=0.2,
            max_retries=0,
        )
        fallback_2 = ChatGroq(
            model="openai/gpt-oss-20b",
            api_key=settings.GROQ_API_KEY,
            temperature=0.2,
            max_retries=0,
        )
        llm = primary_llm.with_fallbacks([fallback_1, fallback_2])
        _agent = create_agent(
            llm,
            tools=[
                agent_tools.get_attraction_categories,
                agent_tools.filter_attractions,
                agent_tools.filter_global_spots,
                agent_tools.get_attraction_details,
                agent_tools.get_all_packages,
                agent_tools.get_package_details,
                agent_tools.manage_cart,
                agent_tools.view_cart,
                agent_tools.checkout_cart,
            ],
            checkpointer=memory,
            system_prompt=system_prompt,
        )
    return _agent


def _extract_ui_payload(user_message: str, messages: List[Any]) -> Optional[Dict[str, Any]]:
    """
    Choose an adaptive UI layout (carousel, list, detail, chart_only, or None)
    tailored strictly to the user's question and the tools invoked this turn.
    """
    last_human_idx = -1
    for idx, msg in enumerate(messages):
        if isinstance(msg, HumanMessage):
            last_human_idx = idx

    turn_messages = messages[last_human_idx + 1 :] if last_human_idx >= 0 else messages
    q_lower = user_message.lower()
    wants_list = any(w in q_lower for w in ["list", "recommend", "top", "suggest", "spots", "places"])
    wants_chart = any(w in q_lower for w in ["compare", "price", "cost", "chart", "packages", "cart"])

    for msg in reversed(turn_messages):
        if not isinstance(msg, ToolMessage):
            continue
        try:
            data = json.loads(msg.content)
        except Exception:
            continue

        tool_name = getattr(msg, "name", "")

        # 1. All Tour Packages -> Carousel + Price Comparison Chart
        if tool_name == "get_all_packages" and isinstance(data, list) and data:
            cards = [
                {
                    "id": p.get("id"),
                    "item_type": "package",
                    "title": p.get("title"),
                    "subtitle": p.get("location"),
                    "meta": p.get("duration"),
                    "rating": p.get("rating"),
                    "price": float(p.get("pricePerPerson", 49999)),
                    "image": _resolve_image(p),
                }
                for p in data
            ]
            chart = {
                "title": "Package Price Comparison (₹ / person)",
                "unit": "₹",
                "items": [
                    {
                        "label": str(p.get("title", "")).split(" ")[0],
                        "full_label": p.get("title"),
                        "value": float(p.get("pricePerPerson", 0)),
                    }
                    for p in data
                ],
            }
            return {"layout": "carousel", "cards": cards, "chart": chart}

        # 2. Single Package or Attraction Detail -> Rich Spotlight Detail Card
        if tool_name in ("get_package_details", "get_attraction_details") and isinstance(data, dict) and not data.get("error"):
            is_pkg = tool_name == "get_package_details" or "pricePerPerson" in data
            price = (
                float(data.get("pricePerPerson", 49999))
                if is_pkg
                else float(TIER_PRICES.get((data.get("priceLevel") or "moderate").lower(), 3999))
            )
            card = {
                "id": data.get("id"),
                "item_type": "package" if is_pkg else "attraction",
                "title": data.get("title") or data.get("name"),
                "subtitle": data.get("location") or data.get("city") or data.get("category"),
                "meta": data.get("duration") or data.get("bestTime") or data.get("vibe"),
                "rating": data.get("rating"),
                "price": price,
                "image": _resolve_image(data),
                "highlights": (data.get("highlights") or ([data.get("highlight")] if data.get("highlight") else []))[:4],
                "description": data.get("subtitle") or data.get("description"),
            }
            return {"layout": "detail", "cards": [card], "chart": None}

        # 3. Filtered Dubai Attractions -> List when recommending/listing, Carousel when browsing
        if tool_name == "filter_attractions" and isinstance(data, list) and data:
            cards = [
                {
                    "id": a.get("id"),
                    "item_type": "attraction",
                    "title": a.get("title"),
                    "subtitle": a.get("category") or a.get("location"),
                    "meta": a.get("duration") or a.get("bestTime"),
                    "rating": a.get("rating"),
                    "price": float(TIER_PRICES.get((a.get("priceLevel") or "moderate").lower(), 3999)),
                    "image": _resolve_image(a),
                }
                for a in data
            ]
            layout = "list" if wants_list or len(cards) <= 4 else "carousel"
            chart = (
                {
                    "title": "Attraction Ratings",
                    "unit": "★",
                    "items": [
                        {"label": str(a.get("title", ""))[:14], "full_label": a.get("title"), "value": float(a.get("rating", 4.5))}
                        for a in data
                    ],
                }
                if wants_chart
                else None
            )
            return {"layout": layout, "cards": cards, "chart": chart}

        # 4. Global Hotspots -> Editorial List with Destination Images
        if tool_name == "filter_global_spots" and isinstance(data, list) and data:
            cards = [
                {
                    "id": s.get("id"),
                    "item_type": "attraction",
                    "title": s.get("name"),
                    "subtitle": f"{s.get('city', '')}, {s.get('country', '')}".strip(", "),
                    "meta": s.get("vibe"),
                    "rating": s.get("rating"),
                    "price": 2999.0,
                    "image": _resolve_image(s),
                }
                for s in data
            ]
            return {"layout": "list" if wants_list or len(cards) <= 5 else "carousel", "cards": cards, "chart": None}

        # 5. View Cart -> Cost Breakdown Chart (only if items exist)
        if tool_name == "view_cart" and isinstance(data, dict) and data.get("items"):
            cart_items = data["items"]
            chart = {
                "title": "Cart Cost Breakdown (₹)",
                "unit": "₹",
                "items": [
                    {
                        "label": str(i.get("title", ""))[:14],
                        "full_label": i.get("title"),
                        "value": float(i.get("total_price", 0)),
                    }
                    for i in cart_items
                ],
            }
            return {"layout": "chart_only", "cards": [], "chart": chart}

    return None


def _used_cart_tool(messages: List[Any]) -> bool:
    last_human_idx = -1
    for idx, msg in enumerate(messages):
        if isinstance(msg, HumanMessage):
            last_human_idx = idx
    turn_messages = messages[last_human_idx + 1 :] if last_human_idx >= 0 else messages
    return any(
        isinstance(m, ToolMessage) and getattr(m, "name", "") in ("manage_cart", "view_cart", "checkout_cart")
        for m in turn_messages
    )


def run_agent_turn(message: str, thread_id: str, session_id: Optional[str] = None) -> Tuple[str, Optional[Dict[str, Any]], bool]:
    agent_tools.CURRENT_SESSION_ID = session_id or thread_id
    agent = get_agent()
    result = agent.invoke(
        {"messages": [{"role": "user", "content": message}]},
        config={"configurable": {"thread_id": thread_id}},
    )
    messages = result["messages"]
    reply = messages[-1].content
    ui_payload = _extract_ui_payload(message, messages)
    cart_action = _used_cart_tool(messages)
    return reply, ui_payload, cart_action
