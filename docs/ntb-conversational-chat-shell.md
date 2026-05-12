# NTB conversational chat shell — layout architecture

Visual reference: **embedded task cards inside a chat stream** + **task rail** (FinAgent / enterprise chat banking style). Use your reference screenshot alongside this doc when tuning spacing, bubble radius, and chip labels.

**FinAgent-style** — one scrollable **chat stream** (assistant on the left), **embedded action cards** (forms / OTP) centered in the stream, **task rail** fixed on the right (existing `NtbTaskProgressSidebar`), **composer** pinned to the bottom of the chat column (demo-only until wired to support).

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Agent header (logo, view toggle)                                        │
├────────────────────────────────┬────────────────────────────────────────┤
│  CHAT COLUMN (flex-1, min-h-0)  │  TASK RAIL (sidebar, sticky)           │
│  ┌──────────────────────────┐  │  ┌──────────────────────────────────┐  │
│  │ Flow chip (top-right)    │  │  │ Task progress                    │  │
│  ├──────────────────────────┤  │  │ …                                │  │
│  │ scroll:                  │  │  └──────────────────────────────────┘  │
│  │  • transcript bubbles     │  │                                          │
│  │  • current guidance bubble│  │                                          │
│  │  • ACTION CARD (children) │  │                                          │
│  │  [scroll anchor]         │  │                                          │
│  ├──────────────────────────┤  │                                          │
│  │ COMPOSER (sticky in col)  │  │                                          │
│  └──────────────────────────┘  │                                          │
└────────────────────────────────┴────────────────────────────────────────┘
│  Agent bottom bar (Back + step CTAs) — global, outside chat column        │
└─────────────────────────────────────────────────────────────────────────┘
```

## Responsibilities

| Piece | Source | Role |
|--------|--------|------|
| **Transcript** | `NtbConversationalTranscript.tsx` | Past assistant turns + session opener + “step saved” confirmations. No own scroll container. |
| **Guidance** | `NtbConversationalShell.tsx` | Latest assistant line for the *current* step (before the action card). |
| **Action card** | `NtbConversationalShell.tsx` wraps `{children}` | The live step UI (`StepWelcome`, `StepKycChoice`, …) framed as an in-thread card (`max-w-lg`, white, shadow). |
| **Composer** | `NtbConversationalShell.tsx` | Chat-input affordance; demo placeholder until hooked to FAQ / LLM. |
| **Task rail** | `NtbTaskProgressSidebar.tsx` | Canonical step list + done/current/pending. |
| **Primary CTAs** | `AgentLayout` bottom bar | Continue / OTP etc. from each step (`bottomBarContent`). |

## Construction rules

1. **New assistant copy** → extend `ASSISTANT_INTRO` in `NtbConversationalShell.tsx` (key = base step id after `:`).
2. **New “message” in history** → transcript is derived from `journeySteps.slice(0, currentStepIndex)`; no manual append API.
3. **Rich blocks inside chat** (offers, legal) → prefer **card inside the scroll region** (same wrapper as `{children}`) or a dedicated child component rendered by the step.

## Styling tokens (NTB chat column)

- Canvas: cool gray (`bg-[#eceff2]` / similar).
- Assistant bubble: light fill + `rounded-2xl rounded-tl-sm` + bot avatar column.
- Action card: white, `rounded-2xl`, `shadow-md`, `max-w-lg` centered.

This keeps **one vertical rhythm** so the prototype reads as a chatbot, not a form with a sidebar transcript.
