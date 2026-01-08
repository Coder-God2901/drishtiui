# Queue Pressure Map Feature

## Overview
The Queue Pressure feature transforms the Heatmap & Crowd Density visualization to focus exclusively on queue locations, providing real-time intelligence about wait times, queue lengths, and spillover risks.

## How to Use

1. **Navigate to Heatmap & Crowd Density page** from the Event Command Center
2. **Click the purple "Queue Pressure" toggle button** in the map controls (top-right of map)
3. **Observe the map transformation:**
   - Zone density markers disappear
   - Queue location markers appear with type-specific icons
   - Legend updates to show queue risk levels
   - Compact summary card appears showing queue statistics

## Visual Features

### Queue Markers
When Queue Pressure mode is **active**, the map displays:

- **🚻 Restroom queues** (RR-A, RR-B, RR-C)
- **🍔 Food stall queues** (FS-1, FS-2)
- **🛍️ Merchandise queues** (MER-1)

### Color Coding
Markers are color-coded by spillover risk:
- **🔴 Red**: HIGH risk (≥85% capacity) - Action required
- **🟠 Orange**: MEDIUM risk (60-85%) - Monitor closely
- **🟢 Green**: LOW risk (<60%) - Normal operations

### Interactive Tooltips
**Hover over any queue marker** to see:
- Queue ID (e.g., "RR-A")
- Predicted wait time (e.g., "Wait: 8 min")
- Queue length estimate (e.g., "15 people")
- Risk level (HIGH/MEDIUM/LOW)

### Queue Monitor Card
A compact summary card appears in the top-right showing:
- Total queues monitored
- Number of HIGH risk queues
- Number of MEDIUM risk queues
- Number of queues operating normally
- Status indicator (Action Required / All Normal)

### Dynamic Legend
The map legend automatically updates to show:
- Queue risk level thresholds
- Queue type icons (🚻 🍔 🛍️)

## Queue Intelligence

### Prediction Algorithm
Uses M/M/1 queueing theory to calculate:
- **Predicted wait times** based on current queue length and processing rates
- **Spillover risk** based on capacity utilization
- **Queue dynamics** including arrival and service rates

### Real-Time Updates
- Predictions refresh every **15 seconds**
- Mock forecasts update every **10 seconds**
- Visual indicators show when predictions are updating

### Alternative Suggestions
For HIGH risk queues, the system:
- Identifies alternative nearby queues with lower wait times
- Calculates distance to alternatives
- Suggests best alternatives to reduce congestion

## Technical Details

### Queue Configurations
Currently monitoring 6 queues:
- **RR-A** (Zone Z1): Restroom, capacity 15
- **RR-B** (Zone Z2): Restroom, capacity 12
- **RR-C** (Zone Z4): Restroom, capacity 10
- **FS-1** (Zone Z3): Food stall, capacity 20
- **FS-2** (Zone Z5): Food stall, capacity 18
- **MER-1** (Zone Z2): Merchandise, capacity 25

### Zone Adjacency
Defines which zones are near each other for alternative queue suggestions.

### Processing Rates
Varies by queue type:
- Restrooms: ~2 min/person
- Food stalls: ~3 min/person
- Merchandise: ~4 min/person

## Use Cases

### For Operations Teams
- **Proactive staff deployment** to HIGH risk queues before congestion occurs
- **Monitor multiple queues** simultaneously from a single view
- **Identify patterns** in queue formation across different areas

### For Facility Management
- **Capacity planning** based on predicted queue loads
- **Resource allocation** to prevent spillover
- **Optimize queue configurations** using historical data

### For Real-Time Decision Making
- **Quick visual assessment** of queue health across the venue
- **Prioritize interventions** for highest risk queues
- **Track effectiveness** of deployed countermeasures

## Comparison: Normal vs Queue Pressure Mode

| Feature | Normal Mode | Queue Pressure Mode |
|---------|-------------|---------------------|
| **Markers** | Zone density markers | Queue location markers |
| **Colors** | Crowd density levels | Queue risk levels |
| **Legend** | Density thresholds | Risk thresholds + queue types |
| **Tooltips** | Zone name | Queue details + wait times |
| **Overlay** | None | Queue Monitor summary card |
| **Focus** | Overall crowd distribution | Specific queue intelligence |

## Tips

1. **Toggle frequently** - Switch between modes to understand both crowd density and queue pressure
2. **Look for patterns** - RED markers clustered in one area indicate systemic issues
3. **Use tooltips** - Hover over markers to get detailed wait time information
4. **Monitor the summary** - Quick glance at the Queue Monitor card shows overall health
5. **Plan ahead** - HIGH risk predictions give you time to deploy countermeasures

## Known Behaviors

### Map Transformation
- Slight dimmer overlay appears when Queue Pressure is active
- Smooth transition between marker sets
- No flickering or rapid blinking

### Data Updates
- Predictions compute in background (15s cycle)
- Mock forecasts simulate real-time sensor data (10s cycle)
- No jarring visual changes during updates

### Performance
- Fully client-side - no backend calls required
- Efficient re-rendering using React hooks
- Optimized for 6-10 queues per venue

## Troubleshooting

**Issue**: Queue markers not showing
- **Solution**: Ensure queuePredictions has data (check console logs)

**Issue**: Map appears empty when toggled
- **Solution**: Wait 2-3 seconds for first prediction cycle to complete

**Issue**: Tooltips not appearing on hover
- **Solution**: Ensure you're clicking on the marker (not just the label)

**Issue**: Colors seem incorrect
- **Solution**: Verify queue capacity settings match actual venue capacity

## Future Enhancements

Planned improvements:
- Historical queue pattern analysis
- Integration with real-time sensor data (replacing mock forecasts)
- Predictive alerts sent to staff devices
- Custom queue configurations per event
- Advanced alternative queue routing algorithms

---

**Last Updated**: Implementation completed with visual map transformation
**Feature Status**: ✅ Fully functional with interactive tooltips and dynamic legend
