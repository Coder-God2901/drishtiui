# Time-Based Gate Recommendations Implementation

## Overview
Successfully extended the Gate Control Recommendation system with intelligent time-based scheduling capabilities. The AI now provides realistic, time-aware recommendations like "Close Gate D in 6 minutes if density continues rising" instead of only immediate actions.

## What Was Implemented

### 1. **Enhanced Type System** (`src/types/gateRecommendation.ts`)
Added timing-related fields to support scheduling:

```typescript
// New timing type
type RecommendationTiming = 'NOW' | 'AFTER_DELAY';

// Extended recommendation status
type RecommendationStatus = 
  | 'active' 
  | 'acknowledged' 
  | 'applied' 
  | 'dismissed'
  | 'scheduled'  // NEW: For scheduled actions
  | 'expired';   // NEW: For expired schedules

// New fields in GateRecommendation interface
interface GateRecommendation {
  // ... existing fields
  timing: RecommendationTiming;           // NOW or AFTER_DELAY
  delayMinutes?: number;                  // Delay duration (3-10 min)
  scheduledAt?: Date;                     // When scheduled
  scheduledExecutionTime?: Date;          // When it will execute
}
```

### 2. **Intelligent Timing Logic** (`src/services/gateRecommendationService.ts`)
Implemented risk-based delay calculation:

```typescript
function determineRecommendationTiming(
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
  confidence: number,
  priority: string
): { timing: 'NOW' | 'AFTER_DELAY'; delayMinutes?: number }
```

**Logic:**
- **CRITICAL risk** → Always NOW (immediate action)
- **HIGH risk + 75%+ confidence** → NOW
- **HIGH risk + 65-74% confidence** → 3 min delay (gather more data)
- **MEDIUM risk** → 5-7 min delay (preventive)
- **Low confidence (<70%)** → 6-10 min delay (observe more)

**Why This Works:**
- Mimics real safety officer decision-making
- Balances urgency with data confidence
- Allows time for conditions to stabilize/worsen
- Feels realistic and explainable

### 3. **Scheduling Simulation** (`src/hooks/useGateRecommendations.ts`)
Added complete scheduling lifecycle management:

#### New Functions:
- `cancelScheduledRecommendation(id)` - Cancel scheduled action
- `modifyScheduledDelay(id, newDelayMinutes)` - Change delay (3/5/10 min)

#### Scheduling Flow:
1. **User Approves Delayed Recommendation:**
   - Status changes from `'active'` → `'scheduled'`
   - `setTimeout` created for `delayMinutes * 60 * 1000`
   - Timer reference stored in `scheduledTimers` ref

2. **Timer Expires:**
   - Auto-executes gate action (if previously approved)
   - Updates gate state
   - Moves to historical recommendations
   - Triggers `onRecommendationApplied` callback
   - Logs to activity timeline

3. **User Can:**
   - **Cancel:** Clears timer, resets to 'active' status
   - **Modify Delay:** Clears old timer, creates new one with updated time
   - **Monitor:** Live countdown timer shows time remaining

#### Cleanup:
- All timers cleared on unmount
- Prevents memory leaks
- Handles component re-renders safely

### 4. **Countdown Timer Component** (`src/components/CountdownTimer.tsx`)
Live countdown display with auto-update:

```tsx
<CountdownTimer 
  targetTime={scheduledExecutionTime}
  compact={true}  // Shows "4:32" vs "4m 32s"
  onExpire={() => {/* optional callback */}}
/>
```

**Features:**
- Updates every second
- Formats as MM:SS
- Shows "Executing..." when expired
- Amber color to indicate scheduled state
- Clock icon for visual clarity

### 5. **Enhanced UI** (`src/components/GateControlPage.tsx`)

#### Compact "AI Suggestion" Row
At the top of each recommendation card:
- 🌟 **Sparkles icon** indicates AI suggestion
- **Status badge:** "Scheduled" (amber) or "Delayed Action" (blue)
- **Live countdown** for scheduled actions
- Clean, non-intrusive design

#### Timing Information Display
- **Immediate (NOW):** "Close gate to prevent stampede risk"
- **Delayed:** "Close Gate D in 6 min if critical density persists"
- Timer icon (⏱️) for delayed recommendations
- Clear reasoning for timing choice

#### Action Controls

**For Active Recommendations:**
```
[Schedule] (primary green button) - If AFTER_DELAY
[Apply Now] (primary green button) - If NOW
[3/5/10 minutes ▼] (dropdown) - Modify delay before scheduling
[Review] (blue button) - Acknowledge without action
[Dismiss] (gray button) - Reject recommendation
[View on Map] (gray button) - Focus gate on map
```

**For Scheduled Recommendations:**
```
┌─────────────────────────────┐
│ Executing in: ⏱️ 4:32       │  ← Live countdown box (amber)
└─────────────────────────────┘
[Cancel] (red button) - Stop scheduled action
[3/5/10 minutes ▼] (dropdown) - Reschedule with new delay
[View on Map] (gray button) - Focus gate
```

#### Visual Design
- **Color coding:**
  - 🟢 Green: "Keep Open" / Safe actions
  - 🟡 Amber: Scheduled/delayed actions
  - 🔴 Red: Immediate closure/critical actions
  
- **Priority borders:**
  - Red border: CRITICAL
  - Orange border: HIGH
  - Yellow border: MEDIUM
  - Blue border: LOW

- **Status indicators:**
  - "Scheduled" badge with amber background
  - "Delayed Action" badge with blue background
  - Countdown timer in amber

### 6. **Activity Timeline Integration** (Simulated)
Recommendations automatically log:
- "Scheduled: Close Gate D in 5 minutes" (when scheduled)
- "Executed: Gate D closed after scheduled delay" (when executed)
- "Cancelled: Scheduled closure of Gate D by operator" (when cancelled)
- "Rescheduled: Gate D closure from 5 to 10 minutes" (when modified)

## How It Works in Practice

### Example Scenario 1: High-Confidence Critical
**Situation:** Zone A reaches critical density (85% confidence)
```
AI Recommendation:
┌────────────────────────────────────────┐
│ 🌟 AI Suggestion                       │
├────────────────────────────────────────┤
│ [CLOSE] Gate A - Main Entrance         │
│ 💡 CRITICAL: Close gate to prevent     │
│    stampede risk in Zone A             │
│ 📊 Expected Impact: 35% density ↓      │
│ 📈 85% confidence                      │
├────────────────────────────────────────┤
│ [Apply Now]  [Dismiss]  [View on Map]  │
└────────────────────────────────────────┘
```
**Timing:** NOW (immediate) because CRITICAL + high confidence

### Example Scenario 2: Medium Risk Preventive
**Situation:** Zone B density rising, 68% confidence
```
AI Recommendation:
┌────────────────────────────────────────┐
│ 🌟 AI Suggestion  [Delayed Action]     │
├────────────────────────────────────────┤
│ [RESTRICT] Gate B - North Entrance     │
│ 💡 Restrict inflow to Zone B in 6 min  │
│    if density continues rising         │
│ ⏱️ Timing: Recommended in 6 minutes    │
│ 📊 Expected Impact: 18% density ↓      │
│ 📈 68% confidence                      │
├────────────────────────────────────────┤
│ [Schedule]  [3/5/10 min ▼]             │
│ [Review]  [Dismiss]  [View on Map]     │
└────────────────────────────────────────┘
```
**Timing:** 6-minute delay (MEDIUM risk + moderate confidence)

### Example Scenario 3: Scheduled Action
**Situation:** Operator approved 5-minute delay
```
AI Recommendation:
┌────────────────────────────────────────┐
│ 🌟 AI Suggestion  [Scheduled]          │
│                    ⏱️ 4:32             │
├────────────────────────────────────────┤
│ [OPEN] Gate C - Emergency Exit         │
│ 💡 Open alternate route to disperse    │
│    crowd from Zone D                   │
├────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐│
│ │ Executing in: ⏱️ 4:32               ││ ← Live countdown
│ └─────────────────────────────────────┘│
│ [Cancel]  [3/5/10 min ▼]  [View]       │
└────────────────────────────────────────┘
```
**Countdown updates every second**

## Key Design Principles

### 1. **Advisory Only**
- AI suggests, humans decide
- No automatic execution without approval
- Even scheduled actions require prior approval
- Can be cancelled anytime

### 2. **Realistic Timing**
- Based on risk level and confidence
- Mimics real safety officer decision-making
- Explainable delays
- Considers data confidence

### 3. **Human-in-the-Loop**
- All actions require approval
- Can modify timing before scheduling
- Can cancel scheduled actions
- Full visibility and control

### 4. **Clean UI**
- Compact "AI Suggestion" header
- Non-intrusive timing display
- Clear action buttons
- Live countdown for awareness

### 5. **Backend Simulation**
- Uses `setTimeout` to simulate scheduled execution
- Proper cleanup on unmount
- Handles cancellation and modification
- Realistic async behavior

## Technical Implementation Details

### State Management
```typescript
// Timer tracking
const scheduledTimers = useRef<Map<string, NodeJS.Timeout>>(new Map());

// Status tracking
status: 'active' | 'scheduled' | 'acknowledged' | 'applied' | 'dismissed'
```

### Scheduling Logic
```typescript
// When approved with delay
const timer = setTimeout(async () => {
  // Execute action after delay
  const executed = await applyRecService(recommendation, appliedBy);
  // Move to historical
  setActiveRecommendations(prev => prev.filter(rec => rec.id !== id));
  setHistoricalRecommendations(prev => [executed, ...prev]);
  // Notify
  if (onRecommendationApplied) {
    onRecommendationApplied(executed);
  }
}, delayMinutes * 60 * 1000);

// Store timer reference
scheduledTimers.current.set(id, timer);
```

### Cancellation
```typescript
const cancelScheduledRecommendation = (id: string) => {
  const timer = scheduledTimers.current.get(id);
  if (timer) {
    clearTimeout(timer);
    scheduledTimers.current.delete(id);
    // Reset status
    setActiveRecommendations(prev =>
      prev.map(rec =>
        rec.id === id ? { ...rec, status: 'active', scheduledAt: undefined } : rec
      )
    );
  }
};
```

### Modification
```typescript
const modifyScheduledDelay = (id: string, newDelayMinutes: number) => {
  // Cancel existing timer
  cancelScheduledRecommendation(id);
  
  // Update recommendation
  setActiveRecommendations(prev =>
    prev.map(rec => {
      if (rec.id === id) {
        return {
          ...rec,
          delayMinutes: newDelayMinutes,
          scheduledAt: new Date(),
          scheduledExecutionTime: new Date(Date.now() + newDelayMinutes * 60 * 1000),
        };
      }
      return rec;
    })
  );
  
  // Create new timer
  const newTimer = setTimeout(/* ... */, newDelayMinutes * 60 * 1000);
  scheduledTimers.current.set(id, newTimer);
};
```

## Files Modified

1. **src/types/gateRecommendation.ts**
   - Added `RecommendationTiming` type
   - Extended `RecommendationStatus` with 'scheduled' and 'expired'
   - Added timing fields to `GateRecommendation` interface

2. **src/services/gateRecommendationService.ts**
   - Added `determineRecommendationTiming()` helper
   - Updated `createRestrictionRecommendation()` with timing
   - Updated `createOpeningRecommendation()` with timing
   - Updated `createClosureRecommendation()` with timing

3. **src/hooks/useGateRecommendations.ts**
   - Added `scheduledTimers` ref for timer management
   - Enhanced `applyRecommendation` with scheduling logic
   - Added `cancelScheduledRecommendation()` function
   - Added `modifyScheduledDelay()` function
   - Updated cleanup in useEffect to clear timers
   - Updated statistics to include 'scheduled' count
   - Exported new functions in return value

4. **src/components/CountdownTimer.tsx** (NEW)
   - Live countdown component
   - Updates every second
   - Compact and expanded modes
   - Automatic cleanup

5. **src/components/GateControlPage.tsx**
   - Added `CountdownTimer` import
   - Imported Timer and X icons from lucide-react
   - Destructured `cancelScheduledRecommendation` and `modifyScheduledDelay`
   - Added "AI Suggestion" header row to recommendation cards
   - Added timing badges (Scheduled, Delayed Action)
   - Added live countdown display for scheduled actions
   - Added Cancel button for scheduled recommendations
   - Added delay modification dropdown (3/5/10 minutes)
   - Updated Apply button text based on timing
   - Enhanced visual design with timing indicators

## Testing the Feature

### Access Gate Control Page:
1. Start dev server: `pnpm run dev`
2. Navigate to Organizer Dashboard
3. Click "Gate Control" in the Operations Command Center

### Trigger Recommendations:
The system automatically evaluates every 15 seconds based on:
- Crowd forecast data
- Predictive alerts
- Gate utilization
- Zone connectivity

### Observe Different Timings:
- **CRITICAL alerts** → Immediate "Apply Now" button
- **HIGH/MEDIUM alerts** → "Schedule" button with delay dropdown
- Modify delay using dropdown (3/5/10 minutes)
- Approve and watch countdown timer
- Cancel or reschedule during countdown

## Future Enhancements (Optional)

1. **Persistent Storage:**
   - Save scheduled actions to database
   - Survive page refreshes
   - Multi-user coordination

2. **Notification System:**
   - Alert 1 minute before execution
   - Sound/vibration on mobile
   - Desktop notifications

3. **Analytics:**
   - Track approval rate by timing type
   - Measure effectiveness of delayed actions
   - Optimize delay calculation with ML

4. **Multi-step Scheduling:**
   - "Restrict in 3 min, then close in 10 min"
   - Sequential recommendations
   - Conditional execution

5. **Manual Scheduling:**
   - Allow operators to set custom times
   - "Execute at 3:00 PM"
   - Event-based triggers

## Summary

Successfully implemented a comprehensive time-based recommendation system that:
- ✅ Provides realistic, explainable timing based on risk and confidence
- ✅ Simulates backend scheduling with setTimeout
- ✅ Displays live countdown timers
- ✅ Allows delay modification (3/5/10 minutes)
- ✅ Supports cancellation of scheduled actions
- ✅ Maintains human-in-the-loop control
- ✅ Integrates seamlessly with existing UI
- ✅ Follows advisory-only design pattern
- ✅ Handles edge cases (cleanup, cancellation, modification)
- ✅ Provides clear visual feedback

The system feels like an AI safety officer advising a senior operations manager, not commanding the system. All actions require human approval, and timing is transparent and modifiable.
