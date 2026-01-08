# Predictive Queue Management System

## Overview

The Predictive Queue Management system uses crowd forecast data to predict queue wait times, detect spillover risks, and suggest safer alternatives **before** queues become problematic. This proactive approach prevents congestion rather than reacting to it.

## Mental Model

**Think:** Airport queue prediction systems that prevent congestion early, not reactive systems that respond after lines have already formed.

## Architecture

### Core Components

#### 1. **Queue Prediction Service** (`src/services/queuePredictionService.ts`)

**Purpose:** Generate queue predictions using simplified queueing theory

**Key Functions:**
- `predictQueues()` - Main prediction engine
- `assessSpilloverRisk()` - Determine if queue will cause corridor congestion
- `findAlternativeQueues()` - Suggest nearby alternatives
- `calculateQueueMetrics()` - M/M/1 queue approximation

**Algorithm:**
```
1. Estimate arrival rate from zone crowd forecasts
2. Apply queueing theory (M/M/1 model)
3. Calculate wait time and queue length
4. Assess spillover risk (LOW/MEDIUM/HIGH)
5. Find alternative queues with better wait times
6. Add bounded randomness (±10%)
7. Calculate confidence score
```

**Spillover Risk Levels:**
- **LOW**: Queue < 60% capacity, stable
- **MEDIUM**: 60-85% capacity or rising trend
- **HIGH**: > 85% capacity, arrival > service rate, or rapid growth

**No ML Libraries:** Uses mathematical queueing theory formulas, not machine learning.

#### 2. **usePredictiveQueues Hook** (`src/hooks/usePredictiveQueues.ts`)

**Purpose:** React hook for real-time queue prediction updates

**Features:**
- Subscribes to crowd forecast changes
- Recomputes predictions every 15 seconds
- Simulates async backend delay (200-500ms)
- Exposes:
  - `queuePredictions` - All queue predictions
  - `highRiskQueues` - Filtered HIGH/MEDIUM risk queues
  - `lastUpdated` - Timestamp of last update
  - `isPredicting` - Loading state
  - `refreshPredictions()` - Manual refresh

**Usage:**
```typescript
const { queuePredictions, highRiskQueues, isPredicting } = usePredictiveQueues({
  queueConfigs,
  zoneContext,
  enabled: true,
  updateInterval: 15000 // 15 seconds
});
```

#### 3. **Queue Suggestions Component** (`src/components/QueueSuggestions.tsx`)

**Purpose:** Display attendee-friendly queue alternatives

**Design Principles:**
- **No technical jargon** - No "ML", "confidence", "algorithm" terms
- **Calm messaging** - Avoid alarming language
- **Optional suggestions** - Never force or demand action
- **Time-focused** - Show time savings clearly

**Display Rules:**
- Only show if alternative saves ≥3 minutes
- Show top 3 suggestions max
- Sort by time savings
- Use friendly names ("Restroom A" not "RR-A-QUEUE-01")

## Integration Points

### For Organizers

#### 1. **Heatmap & Crowd Density Page**

**Feature:** Queue Pressure Overlay

**Location:** Toggle button in map controls

**Displays:**
- HIGH risk queues prominently
- Wait time estimates
- Queue length (people)
- Alternative suggestions
- Confidence scores

**UI Pattern:**
```tsx
<button onClick={() => setShowQueuePressure(!showQueuePressure)}>
  <ClipboardList /> Queue Pressure
</button>

{showQueuePressure && (
  <QueuePressureOverlay predictions={queuePredictions} />
)}
```

#### 2. **Live Monitoring Dashboard**

**Feature:** HIGH Risk Alert Banner

**Displays When:** `spilloverRisk === 'HIGH'`

**Shows:**
- Alert message: "Queue may cause corridor congestion in X min"
- Current wait time
- Queue length
- Alternative suggestions
- Link to detailed view

**Example:**
```
⚠️ High Queue Pressure Detected - URGENT
Restroom A queue may cause corridor congestion in 6 min
Wait Time: ~15 min • Queue Length: 18 people • Zone: Z2
Suggested Alternative: Restroom C (~4 min)
[View Details →]
```

### For Attendees

#### 1. **Attendee Dashboard**

**Feature:** Smart Queue Tips

**Section:** After Event Timeline, before Quick Access

**Displays:**
- Simple time-saving suggestions
- Friendly queue names
- Time comparison
- Calm, optional tone

**Example:**
```
💡 Save Time

Restroom A: ~15 min
→ Try Restroom C instead: ~4 min
Save 11 minutes
```

**Constraints:**
- Maximum 3 suggestions shown
- Only if alternative saves ≥3 minutes
- No technical terms
- No "HIGH RISK" warnings to attendees

## Queue Configuration

### Queue Config Structure

```typescript
interface QueueConfig {
  id: string;                    // 'RR-A', 'FS-1'
  type: QueueType;               // 'restroom', 'foodstall', etc.
  zoneId: string;                // Associated zone
  serviceRate: number;           // People/minute throughput
  maxQueueLength: number;        // Physical capacity
}
```

### Example Configurations

```typescript
const queueConfigs: QueueConfig[] = [
  { 
    id: 'RR-A', 
    type: 'restroom', 
    zoneId: 'Z1', 
    serviceRate: 2.5,     // 2.5 people/min
    maxQueueLength: 20    // Max 20 people
  },
  { 
    id: 'FS-1', 
    type: 'foodstall', 
    zoneId: 'Z2', 
    serviceRate: 1.5,     // 1.5 people/min
    maxQueueLength: 30    // Max 30 people
  },
];
```

### Service Rate Guidelines

| Queue Type | Typical Rate | Notes |
|------------|--------------|-------|
| Restroom   | 2.0-3.0/min | Single stall: ~2.5, Multi: ~3.0 |
| Food Stall | 1.0-2.0/min | Fast food: ~1.8, Full service: ~1.0 |
| Merchandise| 0.8-1.2/min | Payment processing bottleneck |
| Security   | 1.5-2.5/min | Depends on screening intensity |
| Ticketing  | 1.0-1.5/min | Manual: ~1.0, Automated: ~1.5 |

## Zone Context Configuration

```typescript
interface ZoneContext {
  adjacency: Array<{
    fromZone: string;
    toZone: string;
    distance: number;  // meters
  }>;
}

// Example
const zoneContext: ZoneContext = {
  adjacency: [
    { fromZone: 'Z1', toZone: 'Z2', distance: 50 },
    { fromZone: 'Z2', toZone: 'Z3', distance: 75 },
  ]
};
```

## Feedback Loop Integration

The system automatically recomputes predictions when:

1. **Crowd forecasts update** (every 10-15 seconds)
2. **Gate actions occur** (from Gate Control page)
3. **Manual refresh** (user triggers refresh)

**Implementation:**

```typescript
// Queue predictions hook automatically subscribes to forecast changes
const forecasts = useMockForecasts(); // Updates every 10s

// Predictions recompute automatically when forecasts change
useEffect(() => {
  computePredictions();
}, [forecasts]);
```

**When gate control actions occur:**
- Gate status changes trigger forecast updates
- Forecast updates trigger queue prediction updates
- New predictions appear within 15 seconds
- Activity logged in monitoring timeline

## Prediction Accuracy

### Confidence Scoring

**Base Confidence:** 75%

**Increases For:**
- Stable crowd trends (+15%)
- Moderate arrival rates (+5%)

**Decreases For:**
- Extreme arrival rates (-10%)
- Volatile trends (-10%)

**Range:** 50-100%

### Bounded Randomness

All predictions include ±10% random variation to simulate real-world unpredictability:

```typescript
const randomFactor = 0.9 + Math.random() * 0.2; // 0.9 to 1.1
const predictedWaitTime = baseWaitTime * randomFactor;
```

## API Reference

### Helper Functions

```typescript
// Format wait time for display
formatWaitTime(minutes: number): string
// Examples: "< 1 min", "5 min", "1h 15min"

// Get queue alert message
getQueueAlertMessage(
  prediction: QueuePrediction, 
  queueName: string
): string
// Example: "Restroom A queue may cause corridor congestion in 6 min"

// Get alternative suggestion
getAlternativeSuggestion(
  currentQueue: QueuePrediction,
  currentQueueName: string,
  alternativeQueueName: string
): string
// Example: "Restroom A: 15 min → Restroom C: 4 min"

// Get risk color classes
getRiskColor(risk: 'LOW' | 'MEDIUM' | 'HIGH'): string
// Returns Tailwind CSS classes for styling
```

## Testing & Simulation

### Mock Data

The system includes mock crowd forecasts that:
- Generate realistic zone densities (1.5-4.0 people/sqm)
- Simulate trend changes (increasing/stable/decreasing)
- Update every 10 seconds with small variations
- Create realistic queue scenarios

### Demo Mode

To test the system:

1. **Organizer View:**
   - Go to Heatmap & Crowd Density
   - Toggle "Queue Pressure" overlay
   - Observe risk zones and wait times

2. **Live Monitoring:**
   - Navigate to Live Monitoring
   - Wait for HIGH risk queues to appear
   - Check alert banner at top

3. **Attendee View:**
   - Login as attendee
   - Check "Smart Queue Tips" section
   - See time-saving suggestions

## Performance Considerations

- **Update Frequency:** 15 seconds (configurable)
- **Computation Time:** 200-500ms simulated delay
- **Memory:** Minimal - ~6 queues × 4 predictions = 24 objects
- **Network:** None - fully client-side
- **Battery Impact:** Low - efficient React hooks

## Future Enhancements

### Potential Additions (Not Implemented)

1. **Historical Learning**
   - Track prediction accuracy
   - Adjust service rates based on actual performance
   - Improve confidence scoring

2. **Dynamic Service Rates**
   - Adjust based on time of day
   - Account for staff availability
   - Factor in event phase (opening/peak/closing)

3. **Weather Integration**
   - Increase restroom queue arrivals during rain
   - Adjust food queue patterns in heat

4. **Personalization**
   - Remember attendee preferences
   - Suggest based on location proximity
   - Account for accessibility needs

## Constraints & Limitations

### What This System Does NOT Do

❌ **No Real ML** - Uses queueing theory, not machine learning  
❌ **No Backend Calls** - Fully client-side simulation  
❌ **No Auto-Dispatch** - Advisory only, no forced actions  
❌ **No Auto-Rerouting** - Attendees choose whether to follow suggestions  
❌ **No Historical Data** - Each session starts fresh  
❌ **No Integration with Real Sensors** - Mock forecast data only

### Design Constraints

✓ Keep UI subtle and non-alarming  
✓ Never force attendee actions  
✓ No technical jargon for attendees  
✓ Optional suggestions, not requirements  
✓ Calm, helpful tone throughout

## Troubleshooting

### No Predictions Appearing

**Check:**
1. Is `enabled` prop set to `true`?
2. Are queue configs valid?
3. Are forecasts updating?
4. Check console for errors

### High Risk Not Triggering

**Verify:**
1. Mock forecasts generating high densities?
2. Service rates configured correctly?
3. Max queue lengths reasonable?
4. Spillover risk logic working?

### Alternative Suggestions Empty

**Confirm:**
1. Multiple queues of same type exist?
2. Distance between zones < 200m?
3. Alternative has lower wait time?
4. Time difference ≥ 3 minutes?

## Success Metrics

The system is working correctly when:

✅ Predictions update every 15 seconds  
✅ HIGH risk queues show alert banners  
✅ Attendees see time-saving suggestions  
✅ Alternative queues suggested appropriately  
✅ Confidence scores between 50-100%  
✅ No console errors  
✅ UI remains responsive during updates

---

## Summary

The Predictive Queue Management system provides proactive queue intelligence to prevent congestion before it occurs. Using mathematical queueing theory and crowd forecasts, it predicts wait times, identifies spillover risks, and suggests alternatives - all without backend calls or ML libraries.

**Key Principle:** Prevent problems early, not react after they occur.
