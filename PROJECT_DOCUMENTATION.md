# The Wow World — Complete Project & Agentic AI Implementation Documentation

This document captures the full architecture of **The Wow World** web application and provides a step-by-step engineering blueprint for building its **Agentic AI Travel Concierge** (with multi-turn memory, tool calling, and Add-to-Cart integration) from scratch.

---

## 1. Existing Web Application (`src/`)

### Tech Stack (`package.json`)
| Layer | Technology | Version |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router + Turbopack) | `16.3.4` |
| **UI Library** | React & React DOM | `19.2.8` |
| **Styling** | Tailwind CSS v4 + `@tailwindcss/postcss` | `^4` |
| **Animations & 3D** | GSAP (`^3.15.0`), Lenis (`^1.3.26`), Three.js (`^0.186.1`) | — |
| **Icons & Fonts** | `@iconify/react` (`^6.0.2`), Outfit, Plus Jakarta Sans, Caveat | — |
| **Language** | TypeScript | `^5` |

### Application Routes (`src/app/`)
- `/` ([`page.tsx`](file:///d:/Freelance/WowWorld/src/app/page.tsx)): Home page featuring `HomeHeroSection`, infinite marquee banner, `CanvasSection`, `PopularDestinationsSection`, `GallerySection`, `BannerSection`, and `AosSection`.
- `/about` ([`about/page.tsx`](file:///d:/Freelance/WowWorld/src/app/about/page.tsx)): Brand story and overview.
- `/explore` ([`explore/page.tsx`](file:///d:/Freelance/WowWorld/src/app/explore/page.tsx)): Discovery hub with sub-routes:
  - `/explore/50-things-to-do-in-dubai`
  - `/explore/99-things-to-do-in-dubai`
  - `/explore/amazing-things-to-do-in-dubai`
  - `/explore/[id]` ([`explore/[id]/page.tsx`](file:///d:/Freelance/WowWorld/src/app/explore/%5Bid%5D/page.tsx)): Detailed tour package view (`dubai-luxury`, `maldives-paradise`, `switzerland-alpine`, `bali-explorer`).
- `/plan-trip` ([`plan-trip/page.tsx`](file:///d:/Freelance/WowWorld/src/app/plan-trip/page.tsx)): Interactive trip planner with 97 global tourism hotspots (`PEAK_TOURISM_SPOTS`).
- `/contact` ([`contact/page.tsx`](file:///d:/Freelance/WowWorld/src/app/contact/page.tsx)): Contact & inquiry page.

### Global Layout & Context (`src/app/layout.tsx`, `src/app/Navbar.tsx`)
- `RootLayout` wraps the app in `AuthModalProvider` and `SmoothScroll`, rendering `<Navbar />`, `<main>`, `<Footer />`, and `<AuthModal />`.
- `Navbar` contains the gradient brand logo, 5 navigation links (`Home`, `About As`, `Explore`, `Plan Trip`, `Contact As`), and the `Login & Register` pill button.

### Core Data Assets Embedded in the Frontend
1. **Dubai Attractions** ([`src/data/dubaiThings.ts`](file:///d:/Freelance/WowWorld/src/data/dubaiThings.ts)): `DUBAI_99_THINGS` array (99 attractions with `id`, `number`, `title`, `category`, `priceLevel`, `rating`, `duration`, `highlight`, `description`, `location`, `tag`).
2. **Global Hotspots** ([`src/app/plan-trip/page.tsx`](file:///d:/Freelance/WowWorld/src/app/plan-trip/page.tsx)): `PEAK_TOURISM_SPOTS` array (97 worldwide destinations with `id`, `name`, `city`, `country`, `region`, `vibe`, `lat`, `lng`, `rating`, `description`).
3. **Curated Tour Packages** ([`src/app/explore/[id]/page.tsx`](file:///d:/Freelance/WowWorld/src/app/explore/%5Bid%5D/page.tsx)): `packagesData` map with 4 packages (`dubai-luxury`, `maldives-paradise`, `switzerland-alpine`, `bali-explorer`) containing `pricePerPerson`, `duration`, `highlights`, `itinerary`, `inclusions`, and `exclusions`.

---

## 2. Target Agentic AI Architecture

```mermaid
flowchart TD
    subgraph Frontend ["Next.js 16 Frontend (src/)"]
        Nav["Navbar (Cart Badge)"]
        Chat["ChatWidget (Bottom-Right Floating Window)"]
        Drawer["CartDrawer (Slide-Over Checkout)"]
        Ctx["CartContext (sessionId + REST Sync)"]
        Nav --> Ctx
        Chat --> Ctx
        Drawer --> Ctx
    end

    subgraph Backend ["FastAPI Backend (Agentic_AI/)"]
        Main["main.py (CORS + SQLite Init)"]
        Router["app/api/routers.py (/wow)"]
        ChatAPI["/wow/chat (Session & Thread Bridge)"]
        CartAPI["/wow/cart/* (CRUD + Checkout)"]
        Main --> Router
        Router --> ChatAPI
        Router --> CartAPI
    end

    subgraph Agent ["LangGraph ReAct Agent (wow_agent/)"]
        Graph["create_agent + InMemorySaver (thread_id)"]
        LLM["ChatGroq (Primary + Fallback)"]
        Prompt["System Prompt (Anti-Hallucination Rules)"]
        Tools["9 In-Process Tools"]
        Graph --- LLM
        Graph --- Prompt
        Graph --> Tools
    end

    subgraph Storage ["Data & Persistence"]
        JSON["app/data/*.json (99 Dubai, 97 Global, 4 Packages)"]
        DB[("SQLite: wow_world.db (cart_items, bookings)")]
    end

    Ctx -- "POST /wow/chat" --> ChatAPI
    Ctx -- "GET/POST/PUT/DELETE /wow/cart" --> CartAPI
    ChatAPI --> Graph
    Tools --> JSON
    Tools --> DB
    CartAPI --> DB
```

---

## 3. Step-by-Step Build Guide (From Scratch)

### Phase 1: Backend Foundation, Data Extraction & Database
1. **Create Python Environment**:
   - Create `Agentic_AI/venv` (Python 3.10+) and install:
     `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`, `python-dotenv`, `langchain`, `langchain-groq`, `langgraph`, `groq`.
   - Configure `.env` with `GROQ_API_KEY`, `MODEL_NAME`, and `DATABASE_URL=sqlite:///./wow_world.db`.
2. **Extract Static Catalogs (`extract_data.mjs`)**:
   - Write a small Node script to parse `src/data/dubaiThings.ts`, `src/app/plan-trip/page.tsx`, and `src/app/explore/[id]/page.tsx` into three JSON files under `Agentic_AI/app/data/`:
     - `dubai_attractions.json`
     - `global_spots.json`
     - `packages.json`
   - *Why*: Keeps the backend decoupled from Next.js build files and guarantees deterministic, zero-hallucination catalog lookups.
3. **Database Models (`app/db/session.py`, `app/models/cart.py`)**:
   - `CartItem` (`cart_items`): `id`, `session_id`, `item_type` (`package` | `attraction`), `reference_id`, `title`, `unit_price`, `quantity`, `selected_date`, `time_slot`, `total_price`.
   - `Booking` (`bookings`): `id`, `booking_reference` (`WOW-XXXXX`), `session_id`, `total_amount`, `status`, `customer_name`, `customer_email`, `customer_phone`, `items_json`.
4. **FastAPI REST Endpoints (`app/api/`)**:
   - Mount `/wow/attractions`, `/wow/packages`, and `/wow/cart` (`GET /`, `POST /add`, `PUT /update`, `DELETE /item/{id}`, `DELETE /clear`, `POST /checkout`).

### Phase 2: LangGraph Agent, Thread Memory & Tools
1. **System Prompt (`wow_agent/prompts.py`)**:
   - Define the persona (**The Wow Concierge**), domain boundaries (refuse non-travel queries), and strict anti-hallucination rules:
     - Only recommend places returned by tools.
     - Never disown an item recommended in an earlier turn.
     - Ask for clarification when traveler count is missing/ambiguous.
     - Never invent prices or repeat sections.
2. **In-Process Tools (`wow_agent/tools/`)**:
   - Query local JSON files and SQLite `SessionLocal()` directly inside tools (avoiding recursive HTTP calls back to localhost).
   - **Discovery Tools**: `get_attraction_categories`, `filter_attractions`, `filter_global_spots`, `get_all_packages`, `get_package_details` (compact payload), and unified `get_attraction_details` (searches Dubai, Global, and Packages).
   - **Cart Tools**: `manage_cart` (`add`/`update`/`remove`/`clear`), `view_cart`, `checkout_cart`. Include a deterministic price resolver (`_resolve_item_metadata`) so package prices (`₹129,999`, `₹49,999`, etc.) and attraction tier prices (`Budget: ₹1,499`, `Moderate: ₹3,999`, `Luxury: ₹12,999`) are enforced in Python rather than guessed by the LLM.
3. **Agent Compilation (`wow_agent/agent.py`)**:
   - Initialize `ChatGroq` with `frequency_penalty`/`presence_penalty` and `.with_fallbacks([fallback_llm])` for rate-limit resilience.
   - Compile with `create_agent(..., checkpointer=InMemorySaver(), system_prompt=system_prompt)`.
   - Pass `config={"configurable": {"thread_id": thread_id}}` on every `agent.invoke(...)` so multi-turn follow-ups preserve context.
4. **Chat Endpoint (`app/api/chat.py`)**:
   - `POST /wow/chat` binds `thread_id`, invokes the LangGraph agent, queries the updated `CartItem` count for that session, and returns `{ reply, thread_id, cart_items_count }`.

### Phase 3: Next.js Frontend Integration
1. **Cart & Chat State (`src/context/CartContext.tsx`)**:
   - Generate/persist a `sessionId` in `localStorage`.
   - Manage `cartCount`, `cartSummary`, `isCartOpen`, `isChatOpen`, and expose `refreshCart`, `updateItemQuantity`, `removeItem`, `clearCart`, and `checkoutCart`.
2. **Navbar Cart Button (`src/app/Navbar.tsx`)**:
   - Add a Cart button next to Login & Register displaying the live `cartCount` badge and opening `CartDrawer`.
3. **Floating Concierge Chat (`src/components/Chat/ChatWidget.tsx`)**:
   - Fixed bottom-right button + glassmorphic chat window matching the site theme (`#FC0780` → `#FB352E` → `#F6AB03`).
   - Sends messages to `POST /wow/chat` with `thread_id = sessionId`, calls `refreshCart()` when `cart_items_count` updates, and renders an inline **"View Cart"** CTA when items are added.
4. **Slide-Over Cart Drawer (`src/components/Cart/CartDrawer.tsx`)**:
   - Displays active tickets/packages, quantity steppers, subtotal, and a checkout form that calls `POST /wow/cart/checkout` and displays the `WOW-XXXXX` confirmation voucher.

---

## 4. Key Engineering Lessons Learned
- **Unify Detail Lookups**: If discovery tools search global spots (`global_spots.json`) while detail tools only search Dubai (`dubai_attractions.json`), the agent will contradict itself on follow-up turns. Always unify `get_attraction_details` across all catalogs.
- **Resolve Prices Deterministically**: Never rely on the LLM to pass `unit_price` into `manage_cart`—always look up canonical catalog prices inside the tool.
- **Avoid Self-HTTP Deadlocks**: Tools running inside FastAPI should query local JSON/SQLite directly instead of calling `http://localhost:8000/...`.
- **Rate-Limit & Repetition Guards**: Use `.with_fallbacks([...])`, compact tool JSON outputs, and a post-processing `deduplicate_text()` helper to keep responses fast and clean.
