# Time-Based Recommendation Flow Diagram

## User Journey Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    AI Evaluation Engine                          │
│  (Runs every 15 seconds, analyzes crowd + alerts + gates)       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │  Calculate Risk & Confidence   │
              │  • CRITICAL → NOW              │
              │  • HIGH + 75% → NOW            │
              │  • HIGH + 65% → 3 min delay    │
              │  • MEDIUM → 5-7 min delay      │
              │  • Low confidence → 6-10 min   │
              └───────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │   Generate Recommendation      │
              │   with timing metadata         │
              └───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     UI Displays Card                             │
│                                                                  │
│  ╔═══════════════════════════════════════════════════════════╗  │
│  ║ 🌟 AI Suggestion  [Delayed Action]                        ║  │
│  ╠═══════════════════════════════════════════════════════════╣  │
│  ║ [RESTRICT] Gate B - North Entrance                        ║  │
│  ║ 💡 Restrict inflow to Zone B in 6 min if density rises    ║  │
│  ║ ⏱️ Timing: Recommended in 6 minutes                       ║  │
│  ║ 📊 Expected Impact: 18% density ↓                         ║  │
│  ║ 📈 68% confidence                                         ║  │
│  ╠═══════════════════════════════════════════════════════════╣  │
│  ║ [Schedule]  [3/5/10 min ▼]  [Review]  [Dismiss]  [View]  ║  │
│  ╚═══════════════════════════════════════════════════════════╝  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                  ┌───────────┴───────────┐
                  │                       │
            User Clicks              User Clicks
             "Schedule"               "Dismiss"
                  │                       │
                  ▼                       ▼
    ┌────────────────────────┐   ┌──────────────┐
    │  Set Status: SCHEDULED  │   │  Remove Card │
    │  Create setTimeout()    │   └──────────────┘
    │  Start Countdown Timer  │
    └────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│              Card Updates to Scheduled State                     │
│                                                                  │
│  ╔═══════════════════════════════════════════════════════════╗  │
│  ║ 🌟 AI Suggestion  [Scheduled]          ⏱️ 5:47            ║  │
│  ╠═══════════════════════════════════════════════════════════╣  │
│  ║ [RESTRICT] Gate B - North Entrance                        ║  │
│  ║ 💡 Restrict inflow to Zone B in 6 min if density rises    ║  │
│  ╠═══════════════════════════════════════════════════════════╣  │
│  ║ ┌───────────────────────────────────────────────────────┐ ║  │
│  ║ │ Executing in: ⏱️ 5:47                                 │ ║  │
│  ║ └───────────────────────────────────────────────────────┘ ║  │
│  ║ [Cancel]  [3/5/10 min ▼]  [View on Map]                  ║  │
│  ╚═══════════════════════════════════════════════════════════╝  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                  ┌───────────┴───────────────┐
                  │                           │
            Countdown reaches 0         User clicks "Cancel"
                  │                           │
                  ▼                           ▼
    ┌────────────────────────┐   ┌────────────────────────┐
    │  Execute Gate Action    │   │  clearTimeout()        │
    │  Update Gate Status     │   │  Reset to 'active'     │
    │  Move to Historical     │   │  Show original card    │
    │  Log Activity           │   └────────────────────────┘
    │  Notify Callback        │
    └────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Success Toast                                 │
│  ✅ "Gate B restricted after scheduled delay"                   │
└─────────────────────────────────────────────────────────────────┘
```

## State Transitions

```
    ACTIVE
      │
      ├─→ User clicks "Schedule" → SCHEDULED (timer running)
      │                                │
      │                                ├─→ Countdown expires → APPLIED
      │                                │
      │                                └─→ User clicks "Cancel" → ACTIVE
      │
      ├─→ User clicks "Apply Now" → APPLIED (immediate)
      │
      ├─→ User clicks "Review" → ACKNOWLEDGED
      │                               │
      │                               └─→ User clicks "Apply Now" → APPLIED
      │
      └─→ User clicks "Dismiss" → DISMISSED
```

## Timing Decision Tree

```
                    New Crowd Alert Detected
                              │
                              ▼
                    ┌──────────────────┐
                    │  Risk = CRITICAL? │
                    └──────────────────┘
                           │     │
                    Yes ───┘     └─── No
                     │                │
                     ▼                ▼
            ┌────────────────┐  ┌──────────────┐
            │  timing: NOW    │  │ Risk = HIGH? │
            │  Immediate!     │  └──────────────┘
            └────────────────┘       │     │
                                Yes ─┘     └─ No
                                 │              │
                                 ▼              ▼
                        ┌─────────────────┐  ┌────────────────┐
                        │ Confidence ≥75%?│  │ Risk = MEDIUM? │
                        └─────────────────┘  └────────────────┘
                             │      │              │      │
                      Yes ───┘      └─── No   Yes ─┘      └─ No
                       │                  │     │              │
                       ▼                  ▼     ▼              ▼
            ┌────────────────┐  ┌─────────────┐ ┌──────────┐ ┌──────────┐
            │  timing: NOW    │  │ delay: 3min │ │ delay:   │ │ delay:   │
            └────────────────┘  └─────────────┘ │ 5-7 min  │ │ 6-10min  │
                                                 └──────────┘ └──────────┘
```

## Component Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                     GateControlPage.tsx                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  useGateRecommendations Hook                              │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  gateRecommendationService.ts                       │  │  │
│  │  │  - generateGateRecommendations()                    │  │  │
│  │  │  - determineRecommendationTiming()                  │  │  │
│  │  │  - createRestriction/Opening/ClosureRecommendation()│  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  │                                                            │  │
│  │  State:                                                    │  │
│  │  - activeRecommendations: GateRecommendation[]           │  │
│  │  - scheduledTimers: Map<id, Timeout>                     │  │
│  │                                                            │  │
│  │  Functions:                                                │  │
│  │  - applyRecommendation(id) → Schedule or Execute         │  │
│  │  - cancelScheduledRecommendation(id) → Clear timer       │  │
│  │  - modifyScheduledDelay(id, newDelay) → Reschedule      │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           │                                     │
│                           ▼                                     │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Recommendation Card Rendering                            │  │
│  │  - Shows AI Suggestion header                             │  │
│  │  - Displays timing info                                   │  │
│  │  - Renders CountdownTimer for scheduled                  │  │
│  │  - Action buttons (Schedule/Cancel/Modify)                │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
                           │
                           ▼
        ┌────────────────────────────────────┐
        │    CountdownTimer.tsx              │
        │  - Updates every second            │
        │  - Shows MM:SS format              │
        │  - Auto cleanup on unmount         │
        └────────────────────────────────────┘
```

## Data Flow

```
Crowd Data → useCrowdForecast Hook
     │
     └─→ Predictive Alerts → usePredictiveAlerts Hook
              │
              └─→ Gate States + Zone Connections
                       │
                       ▼
          ┌────────────────────────────────┐
          │  useGateRecommendations Hook   │
          │  (evaluates every 15 seconds)  │
          └────────────────────────────────┘
                       │
                       ▼
          ┌────────────────────────────────┐
          │  gateRecommendationService     │
          │  - Analyze risk levels         │
          │  - Calculate timing            │
          │  - Generate recommendations    │
          └────────────────────────────────┘
                       │
                       ▼
          ┌────────────────────────────────┐
          │  GateRecommendation[]          │
          │  with timing metadata          │
          └────────────────────────────────┘
                       │
                       ▼
          ┌────────────────────────────────┐
          │  UI Renders Cards              │
          │  - Show timing info            │
          │  - Display countdown           │
          │  - Enable scheduling           │
          └────────────────────────────────┘
                       │
                User Interaction
                       │
                       ▼
          ┌────────────────────────────────┐
          │  setTimeout() for scheduling   │
          │  clearTimeout() for cancel     │
          │  Auto-execute on expiry        │
          └────────────────────────────────┘
```

## Example Timing Scenarios

### Scenario 1: CRITICAL - Immediate Action
```
Input:
  riskLevel: 'CRITICAL'
  confidence: 90%
  priority: 'critical'

Output:
  timing: 'NOW'
  delayMinutes: undefined
  
UI:
  [Apply Now] button (green)
  "CRITICAL: Close gate to prevent stampede risk"
```

### Scenario 2: HIGH - Short Delay
```
Input:
  riskLevel: 'HIGH'
  confidence: 70%
  priority: 'high'

Output:
  timing: 'AFTER_DELAY'
  delayMinutes: 3
  
UI:
  [Schedule] button (green)
  [3/5/10 min ▼] dropdown
  "Close Gate D in 3 min if critical density persists"
```

### Scenario 3: MEDIUM - Preventive Delay
```
Input:
  riskLevel: 'MEDIUM'
  confidence: 65%
  priority: 'medium'

Output:
  timing: 'AFTER_DELAY'
  delayMinutes: 5-7 (random)
  
UI:
  [Schedule] button (green)
  [3/5/10 min ▼] dropdown
  "Restrict inflow to Zone B in 6 min if density continues rising"
```

### Scenario 4: LOW Confidence - Observation Delay
```
Input:
  riskLevel: 'MEDIUM'
  confidence: 60%
  priority: 'medium'

Output:
  timing: 'AFTER_DELAY'
  delayMinutes: 6-10 (random)
  
UI:
  [Schedule] button (green)
  [3/5/10 min ▼] dropdown
  "Open Gate C in 8 min if Zone D density continues rising"
```
