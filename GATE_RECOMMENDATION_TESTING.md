# Gate Recommendation Feature - Testing Checklist

## Pre-Testing Setup
- [ ] Ensure dev server is running (`pnpm dev`)
- [ ] Clear browser cache and reload
- [ ] Open browser dev console to check for errors

## Test 1: Gate Control Page - Recommendations Display
1. [ ] Navigate to Gate Control page
2. [ ] Verify "AI Gate Recommendations" section appears (may take up to 15 seconds for first evaluation)
3. [ ] Check recommendation cards display:
   - [ ] Action badge (OPEN/CLOSE/RESTRICT) with appropriate color
   - [ ] Gate name and priority label
   - [ ] Reason with lightbulb icon
   - [ ] Expected impact with trending icon
   - [ ] Confidence bar showing percentage
   - [ ] Affected zones list
4. [ ] Verify "Analyzing..." indicator shows briefly during evaluation
5. [ ] Check acceptance rate and active count in header

## Test 2: Recommendation Actions
1. [ ] Click "Review" button:
   - [ ] Recommendation status changes to "acknowledged"
   - [ ] Toast notification appears
   - [ ] "Apply Now" button becomes available
2. [ ] Click "Apply" (or "Apply Now"):
   - [ ] Gate status updates on map
   - [ ] Gate card updates to reflect new status
   - [ ] Recommendation moves to history
   - [ ] Success toast appears
   - [ ] Recommendation disappears from active list
3. [ ] Generate another recommendation, click "Dismiss":
   - [ ] Recommendation moves to history
   - [ ] Info toast appears
   - [ ] Recommendation disappears from active list

## Test 3: View on Map
1. [ ] Click "View on Map" button:
   - [ ] Selected gate is highlighted on map
   - [ ] Page scrolls to map section
   - [ ] Gate details shown in tooltip

## Test 4: Historical Recommendations
1. [ ] After applying/dismissing recommendations, check history section
2. [ ] Click "View History" details:
   - [ ] Shows up to 5 past recommendations
   - [ ] Each shows action, gate name, and status
   - [ ] Status badge color correct (green=applied, gray=dismissed)

## Test 5: Live Monitoring Integration
1. [ ] Navigate to Live Monitoring page
2. [ ] When gate recommendations exist:
   - [ ] Orange "AI Gate Recommendations" badge appears in header
   - [ ] Badge shows count of active recommendations
   - [ ] Pulsing animation on badge
3. [ ] Click the badge:
   - [ ] Navigates to Gate Control page
   - [ ] Recommendations section is visible

## Test 6: Periodic Evaluation
1. [ ] Stay on Gate Control page for 30+ seconds
2. [ ] Verify recommendations update periodically (every 15 seconds)
3. [ ] Check browser console for no errors
4. [ ] Verify no infinite loop (CPU usage stable)

## Test 7: Statistics Tracking
1. [ ] Apply 2 recommendations
2. [ ] Dismiss 1 recommendation
3. [ ] Check acceptance rate calculation:
   - [ ] Should show 67% (2 applied / 3 total * 100)

## Test 8: Edge Cases
1. [ ] No forecasts available:
   - [ ] Should still load without crashing
   - [ ] May show no recommendations
2. [ ] No predictive alerts:
   - [ ] Should still generate recommendations based on gate utilization
3. [ ] All gates operating normally:
   - [ ] May show no recommendations or low-priority ones

## Test 9: Conflict Resolution
1. [ ] Wait for multiple evaluations
2. [ ] Check that each gate has at most 1 active recommendation
3. [ ] If conflicts occur, highest priority/confidence should be kept

## Test 10: Integration with Other Features
1. [ ] Apply a recommendation that closes a gate
2. [ ] Navigate to map section
3. [ ] Verify gate shows as closed (red marker)
4. [ ] Check affected zones marked as inaccessible if no other gates open

## Performance Tests
- [ ] No console errors during normal operation
- [ ] No React warnings about hooks or re-renders
- [ ] Page remains responsive during evaluation
- [ ] Memory usage stable over 5+ minutes
- [ ] No infinite loops (check CPU usage)

## Visual Tests
- [ ] Recommendation cards responsive on different screen sizes
- [ ] Colors match design system (blue/indigo for AI, priority colors)
- [ ] Icons display correctly (Sparkles, Lightbulb, TrendingDown, etc.)
- [ ] Animations smooth (ping, pulse, transitions)
- [ ] Text readable at all sizes
- [ ] Buttons have proper hover effects

## Accessibility Tests
- [ ] Keyboard navigation works (Tab through buttons)
- [ ] Button labels are descriptive
- [ ] Color contrast sufficient for readability
- [ ] Icons have descriptive purposes

## Expected Mock Behavior
Given the mock data in GateControlPage:
- **Gate C (G3)**: 580/600 capacity = 97% utilization → Should get RESTRICT recommendation
- **Gate A (G1)**: 420/500 capacity = 84% utilization → May get RESTRICT recommendation
- **Gate D (G4)**: 280/700 capacity = 40% utilization → May be suggested to OPEN for relief
- **Gate E (G5)**: Closed → May be suggested to OPEN if adjacent zones need relief

## Known Issues to Watch For
- If recommendations don't appear immediately, wait 15 seconds for first evaluation
- If infinite loop occurs, check browser console for "Maximum update depth" error
- If types error, verify GateState has all required fields (zoneId, zoneName, utilization)
- If recommendations never appear, check that forecasts and alerts are being generated

## Debug Commands
```javascript
// In browser console:

// Check if hooks are working
console.log('Forecasts:', /* inspect useCrowdForecast data */);
console.log('Alerts:', /* inspect usePredictiveAlerts data */);

// Check recommendation state
console.log('Gate States:', /* inspect gateStates array */);
console.log('Zone Connections:', /* inspect zoneConnections */);

// Force re-render
// Modify a gate status and see if recommendations update
```

## Success Criteria
✅ All active recommendations display correctly
✅ All action buttons work as expected
✅ Gate status updates when recommendations applied
✅ Historical recommendations tracked correctly
✅ Live Monitoring indicator appears when recommendations exist
✅ No TypeScript or runtime errors
✅ No infinite loops or performance issues
✅ Statistics calculated correctly
✅ Periodic evaluation works smoothly

## Testing Completed By
- **Date**: _____________
- **Tester**: _____________
- **Browser**: _____________
- **Issues Found**: _____________

## Notes
_____________________________________________
_____________________________________________
_____________________________________________
