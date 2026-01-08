# How to Access the Time-Based Gate Recommendations

## Quick Navigation Steps

### Option 1: Via Live Monitoring Dashboard (Recommended)

1. **Open your browser** at http://localhost:3001

2. **Navigate to an Event:**
   - Click on any event from the landing page
   - Or go to "Organizer Home" → "My Events" → Select any event

3. **Go to Live Monitoring:**
   - From the Event Command Center, click **"Live Monitoring"** in the left sidebar
   - OR click the **"Go Live"** button

4. **Access Gate Control:**
   - In the Live Monitoring dashboard, look for the **"Quick Actions"** section (right side)
   - Click the **"Gate Control"** card (has a door icon 🚪)

### Option 2: Via Event Sidebar

1. Open any event in the Event Command Center

2. In the left sidebar, find and click **"Gate Control"**

3. You should now see the Gate Control Page with AI Recommendations

## What You Should See

### On the Gate Control Page:

#### 1. **Recommendations Section** (Right side panel)
Look for a white panel with the header:
```
🌟 AI Gate Recommendations
```

#### 2. **Recommendation Cards**
Each recommendation will have:
- **Top row:** "🌟 AI Suggestion" with a status badge
- **Timing badge:** Either "Delayed Action" (blue) or "Scheduled" (amber)
- **Gate name and action:** e.g., "[RESTRICT] Gate B - North Entrance"
- **Reason:** Why the action is recommended
- **Timing info:** "⏱️ Timing: Recommended in 6 minutes"
- **Confidence score:** Progress bar showing AI confidence
- **Action buttons:**
  - `[Schedule]` - For delayed recommendations
  - `[Apply Now]` - For immediate recommendations
  - `[3/5/10 min ▼]` - Dropdown to modify delay
  - `[Review]`, `[Dismiss]`, `[View on Map]` buttons

#### 3. **Scheduled Recommendations**
If you schedule an action, you'll see:
- Amber "Scheduled" badge at the top
- **Live countdown timer:** Updates every second (e.g., "⏱️ 4:32")
- **Cancel button** (red) - Stop the scheduled action
- **Delay dropdown** - Change timing to 3/5/10 minutes

## Testing the Feature

### Step-by-Step Test:

1. **Wait for recommendations to appear** (system evaluates every 15 seconds)

2. **Look for a recommendation with "Delayed Action" badge:**
   - This means the AI suggests scheduling it, not immediate execution

3. **Modify the delay (optional):**
   - Use the dropdown to select 3, 5, or 10 minutes

4. **Click "Schedule" button:**
   - Card updates to show "Scheduled" badge
   - Countdown timer appears showing remaining time
   - Cancel button becomes available

5. **Watch the countdown:**
   - Timer updates every second
   - Shows format like "5:47", "4:32", "0:15"

6. **Test cancellation:**
   - Click the "Cancel" button
   - Card reverts to original state
   - Scheduled action is cancelled

7. **Test rescheduling:**
   - While scheduled, change the delay dropdown
   - Countdown resets with new time

## If You Don't See Recommendations

### Possible Reasons:

1. **No High-Risk Zones Yet:**
   - Recommendations only appear when AI detects crowd risks
   - The system needs crowd forecast data to generate recommendations

2. **Waiting for Evaluation:**
   - System evaluates every 15 seconds
   - Wait a moment for the first evaluation cycle

3. **Check Browser Console:**
   - Press F12 to open Developer Tools
   - Look at Console tab for any errors
   - Look for logs like `[useGateRecommendations] Evaluation complete:`

4. **Verify You're on Gate Control Page:**
   - Page title should say "Gate Control Center"
   - You should see a list of gates with Open/Closed status
   - Right panel should have "AI Gate Recommendations" header

## Visual Reference

### What the Recommendation Card Looks Like:

```
┌────────────────────────────────────────────────────────────┐
│ 🌟 AI Suggestion  [Delayed Action]                         │
├────────────────────────────────────────────────────────────┤
│ [RESTRICT] Gate B - North Entrance        HIGH             │
│                                                            │
│ 💡 Reason: Restrict inflow to Zone B in 6 min if          │
│    density continues rising                                │
│                                                            │
│ ⏱️ Timing: Recommended in 6 minutes                        │
│                                                            │
│ 📊 Expected Impact: Density reduction 18%, affects 1 zone │
│                                                            │
│ 📈 [████████░░░░░░░░░] 68% confidence                      │
│                                                            │
│ Affects: Zone B                                           │
├────────────────────────────────────────────────────────────┤
│ [Schedule]  [3/5/10 min ▼]  [Review]  [Dismiss]  [View]  │
└────────────────────────────────────────────────────────────┘
```

### After Scheduling:

```
┌────────────────────────────────────────────────────────────┐
│ 🌟 AI Suggestion  [Scheduled]              ⏱️ 5:47         │
├────────────────────────────────────────────────────────────┤
│ [RESTRICT] Gate B - North Entrance        HIGH             │
│                                                            │
│ 💡 Reason: Restrict inflow to Zone B in 6 min if          │
│    density continues rising                                │
│                                                            │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ Executing in: ⏱️ 5:47                                 │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                            │
│ [Cancel]  [3/5/10 min ▼]  [View on Map]                  │
└────────────────────────────────────────────────────────────┘
```

## Troubleshooting

### Issue: "I'm on Gate Control but see no recommendations"

**Solution:**
1. Check if the "AI Gate Recommendations" panel exists (right side)
2. Look for the text "No active recommendations" or "Evaluating..."
3. The system needs crowd data to generate recommendations
4. Try clicking on different gates to trigger alerts

### Issue: "The countdown doesn't update"

**Solution:**
- Refresh the page (the timer should restart)
- Check browser console for JavaScript errors
- Make sure you're viewing the latest version (hard refresh: Ctrl+F5)

### Issue: "Schedule button doesn't work"

**Solution:**
1. Check browser console (F12) for errors
2. Verify the recommendation has `timing: 'AFTER_DELAY'`
3. Try a hard refresh (Ctrl+F5)

## Key Features to Observe

✅ **Intelligent Timing:** Different recommendations show different delays based on risk
✅ **Live Countdown:** Timer updates every second when scheduled
✅ **Delay Modification:** Change 3/5/10 minutes before or after scheduling
✅ **Cancellation:** Stop scheduled actions anytime
✅ **Visual Feedback:** Clear badges, colors, and status indicators
✅ **Human Control:** Nothing executes without approval

## Need More Help?

If you still can't see the features:
1. Share a screenshot of what you're seeing
2. Check the browser console (F12) for errors
3. Verify the dev server is running (should show "ready" in terminal)
4. Try navigating to: http://localhost:3001 and follow steps above

---

**Server URL:** http://localhost:3001
**Path:** Landing → Event → Live Monitoring → Gate Control (Quick Actions)
