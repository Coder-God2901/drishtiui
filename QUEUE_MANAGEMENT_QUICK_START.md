# Predictive Queue Management - Quick Start

## What Is This?

A real-time system that predicts queue wait times and suggests alternatives **before** queues become problematic. Think: Airport queue prediction that prevents congestion early.

## How To Access

### For Organizers

#### 1. Heatmap & Crowd Density
1. Navigate to "Heatmap & Crowd Density" page
2. Click **"Queue Pressure"** toggle button (purple button in map controls)
3. View overlay showing:
   - HIGH risk queues (red badges)
   - Wait time estimates
   - Queue lengths
   - Alternative suggestions

#### 2. Live Monitoring
1. Go to "Live Monitoring" dashboard
2. HIGH risk queues appear as **red alert banners** at the top
3. Banner shows:
   - Alert message with timing
   - Wait time and queue length
   - Suggested alternatives
   - "View Details" button

### For Attendees

#### Attendee Dashboard
1. Login as attendee
2. Scroll to **"Smart Queue Tips"** section (after Event Timeline)
3. See simple suggestions like:
   ```
   Restroom A: ~15 min
   → Try Restroom C instead: ~4 min
   Save 11 minutes
   ```

## Key Features

### ✅ What It Does

- **Predicts wait times** using queueing theory
- **Detects spillover risk** (LOW/MEDIUM/HIGH)
- **Suggests alternatives** automatically
- **Updates every 15 seconds** in real-time
- **No backend required** - fully client-side
- **No ML libraries** - mathematical formulas only

### ❌ What It Doesn't Do

- No auto-dispatch or forced rerouting
- No backend API calls
- No machine learning models
- No historical data storage
- Suggestions are advisory, not mandatory

## Risk Levels

| Level | Meaning | When It Appears |
|-------|---------|-----------------|
| **LOW** | Queue < 60% capacity | Normal operation |
| **MEDIUM** | 60-85% capacity | Minor congestion risk |
| **HIGH** | > 85% capacity | Corridor congestion likely |

## File Structure

```
src/
├── services/
│   └── queuePredictionService.ts     # Prediction engine
├── hooks/
│   └── usePredictiveQueues.ts        # React hook
├── components/
│   ├── QueueSuggestions.tsx          # Attendee component
│   ├── HeatmapCrowdDensity.tsx       # Organizer overlay
│   ├── LiveMonitoring.tsx            # Alert banners
│   └── AttendeeDashboard.tsx         # Attendee tips
```

## Configuration

### Queue Config Example

```typescript
const queueConfigs: QueueConfig[] = [
  { 
    id: 'RR-A',                  // Queue ID
    type: 'restroom',            // Queue type
    zoneId: 'Z1',                // Associated zone
    serviceRate: 2.5,            // People/minute
    maxQueueLength: 20           // Max capacity
  },
];
```

### Zone Context Example

```typescript
const zoneContext: ZoneContext = {
  adjacency: [
    { fromZone: 'Z1', toZone: 'Z2', distance: 50 },  // meters
  ]
};
```

## Usage Example

```typescript
import { usePredictiveQueues } from '../hooks/usePredictiveQueues';

// In your component
const { queuePredictions, highRiskQueues, isPredicting } = usePredictiveQueues({
  queueConfigs,
  zoneContext,
  enabled: true,
  updateInterval: 15000  // 15 seconds
});

// Show predictions
{highRiskQueues.map(queue => (
  <Alert key={queue.queueId}>
    {queue.queueId}: ~{queue.predictedWaitTime} min wait
    Risk: {queue.spilloverRisk}
  </Alert>
))}
```

## Testing

### Quick Test Steps

1. **Start the app**
2. **Login as organizer**
3. **Go to Heatmap & Crowd Density**
4. **Toggle "Queue Pressure" on**
5. **Wait 15 seconds** for predictions to appear
6. **Look for red/amber zones** indicating risk

Expected: You should see queue predictions with wait times, risk levels, and alternative suggestions.

### Demo Scenarios

Mock forecasts automatically create various scenarios:
- Some zones with HIGH density → HIGH risk queues
- Some zones with MEDIUM density → MEDIUM risk queues
- Some zones with LOW density → LOW risk queues

## Troubleshooting

### "No predictions showing"

✓ Check `enabled` prop is `true`  
✓ Verify queue configs are valid  
✓ Check browser console for errors  
✓ Wait at least 15 seconds for first update

### "All queues show LOW risk"

✓ Mock forecasts might be generating low densities  
✓ Wait a few update cycles (30-45 seconds)  
✓ Check service rates aren't too high  
✓ Verify max queue lengths are realistic

### "No alternative suggestions"

✓ Need multiple queues of same type  
✓ Zones must be within 200m distance  
✓ Time difference must be ≥3 minutes  
✓ Check zone adjacency configuration

## Design Principles

### For Organizers
- Show all technical details
- Display confidence scores
- Use clear risk indicators
- Provide actionable insights

### For Attendees
- **No technical jargon**
- Calm, helpful tone
- Optional suggestions only
- Simple time comparisons
- Friendly queue names

## API Quick Reference

```typescript
// Format functions
formatWaitTime(minutes: number): string
getQueueAlertMessage(prediction, queueName): string
getRiskColor(risk): string

// Hook
usePredictiveQueues({ queueConfigs, zoneContext, enabled, updateInterval })

// Component
<QueueSuggestions queuePredictions={predictions} />
```

## Performance

- **Update Frequency:** 15 seconds
- **Computation Time:** 200-500ms
- **Memory Usage:** Minimal (~24 objects)
- **Network Calls:** None (client-side only)
- **Battery Impact:** Low

## Support

For detailed documentation, see:
- `PREDICTIVE_QUEUE_MANAGEMENT.md` - Full technical documentation
- `src/services/queuePredictionService.ts` - Implementation details
- `src/hooks/usePredictiveQueues.ts` - Hook documentation

## Success Checklist

✅ Predictions updating every 15 seconds  
✅ HIGH risk queues show alert banners  
✅ Attendees see time-saving suggestions  
✅ Alternative queues suggested when available  
✅ UI remains responsive during updates  
✅ No console errors  

---

**Remember:** This system prevents queue problems early rather than reacting after they occur. Like airports predicting queues to prevent congestion.
