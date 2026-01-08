# Digital Twin Evacuation Simulator - Quick Start Guide

## How to Access

### For Event Organizers

1. **Login** to DrishtiX platform
2. Navigate to **Dashboard** → **Digital Twin**
3. Choose between:
   - **Setup** - Configure venue graph
   - **Live** - Run evacuation simulations

---

## Setup Phase (One-time Configuration)

### Navigate to Digital Twin Setup

1. Click **"Digital Twin Setup"** from dashboard
2. Scroll to **"Venue Graph Configuration"** section

### Configure Emergency Exits

For each exit:
- **Name**: e.g., "North Main Exit"
- **Capacity**: Max people per minute (e.g., 200)
- **Status**: Automatically set to "configured"

Example:
```
Exit: North Main Exit
Capacity: 200 people
Status: ✓ Configured
```

### Configure Venue Zones

For each zone:
- **Name**: e.g., "Main Stage Area"
- **Capacity**: Max occupancy (e.g., 500 people)
- **Critical Corridor**: Check if it's a main evacuation path

Example:
```
Zone: Main Stage Area
Capacity: 500 people
☑️ Critical Corridor
```

### Save Configuration

Click **"Save Configuration"** button
- Data stored in browser (localStorage)
- Persists across sessions
- No server upload required

---

## Running Evacuation Simulations

### Navigate to Digital Twin Live

1. Click **"Digital Twin - Live Operations"** from dashboard
2. Scroll to **"Digital Twin Evacuation Simulator"** section

### Step 1: Select Scenario

Choose from 4 pre-configured scenarios:

**1. Partial Evacuation - Main Stage Only**
- Evacuate main stage area due to crowd surge
- Best for: Localized incidents

**2. Full Venue Evacuation**
- Complete evacuation of all areas
- Best for: Major emergencies

**3. North Exit Blocked**
- North exit unavailable, reroute to alternate exits
- Best for: Testing redundancy

**4. Critical Zone - Stage Area**
- Main stage area becomes critical, block and evacuate
- Best for: High-risk zone scenarios

### Step 2: Run Simulation

1. Click **"Run Evacuation Simulation"** button
2. Wait ~0.5-1 second for computation
3. Results appear below

### Step 3: Review Results

#### Summary Metrics (Top Cards)
- **Confidence Score**: Reliability of simulation (70-95% is good)
- **Routes Found**: Number of evacuation paths
- **Bottlenecks**: Critical convergence points
- **Est. Evac Time**: Total evacuation duration

#### Recommended Exit (Green Banner)
- Shows the safest and fastest exit
- Explains why it's recommended
- Use this for primary evacuation planning

#### Route Analysis
For each exit route:
- **Exit Name**: Destination
- **Safety Score**: 0-100 (higher is better)
  - 75-100: Safe (green)
  - 50-74: Moderate (amber)
  - 0-49: Risky (red)
- **Congestion Risk**: LOW/MEDIUM/HIGH
- **Evacuation Time**: Minutes to clear
- **Waypoints**: Number of intermediate points

#### Bottlenecks (Amber/Red Cards)
- **Location**: Where multiple routes converge
- **Severity**: MEDIUM/HIGH/CRITICAL
- **Action**: Deploy extra staff or widen paths

#### Unsafe Zones (Red Pills)
- Zones to avoid during evacuation
- High-risk areas
- Consider blocking access

### Step 4: Take Action

Based on results:
1. **Prepare Staff**: Brief teams on recommended exits
2. **Pre-position Resources**: Medical, security at bottlenecks
3. **Configure Gates**: Open/close based on scenario
4. **Update Signage**: Direct crowds to safe routes
5. **Run Drills**: Practice identified routes

### Step 5: Re-run (Optional)

- Click **"Re-run Simulation"** to recalculate
- Try different scenarios to compare
- Click **"Clear Results"** to reset

---

## Interpreting Results

### What Makes a Good Evacuation Plan?

✅ **High Confidence Score** (80%+)
- Simulation is reliable
- Data quality is good
- Results are actionable

✅ **Multiple Routes** (3+ exits)
- Redundancy built in
- Backup options available
- Flexible response

✅ **High Safety Scores** (75+)
- Routes avoid high-risk areas
- Minimal crowd density
- Clear pathways

✅ **Few Bottlenecks** (0-2)
- Smooth flow
- No convergence points
- Minimal delays

### Warning Signs

⚠️ **Low Confidence Score** (<70%)
- Data may be incomplete
- Results less reliable
- Validate with drills

⚠️ **Single Route** (1 exit)
- No redundancy
- Vulnerable to blockages
- Consider opening more exits

⚠️ **Many Bottlenecks** (3+)
- High congestion risk
- Deploy extra staff
- Consider alternate routes

⚠️ **Long Evacuation Time** (>20 min)
- Capacity issues
- May need phased evacuation
- Review venue design

---

## Best Practices

### Before the Event
1. Run all 4 scenarios during setup
2. Identify common bottlenecks across scenarios
3. Pre-position staff at high-risk areas
4. Brief security teams on recommended routes
5. Update evacuation maps/signage

### During the Event
1. Monitor live crowd metrics
2. Re-run simulation if conditions change
3. Keep alternate routes ready
4. Track simulation confidence scores
5. Log results in activity timeline

### After the Event
1. Compare simulation vs actual crowd flow
2. Note any deviations from predictions
3. Update venue configuration for next event
4. Archive simulation results
5. Refine scenarios based on learnings

---

## Troubleshooting

### No Routes Found
**Cause**: All exits blocked or no valid paths exist
**Solution**: 
- Check scenario configuration
- Ensure at least one exit is open
- Verify zone connections in setup

### Low Confidence Score
**Cause**: Insufficient or low-quality data
**Solution**:
- Update crowd forecasts
- Add more predictive alerts
- Verify safety signals are current

### Very Long Evacuation Time
**Cause**: High crowd density or limited capacity
**Solution**:
- Open additional exits
- Reduce event capacity
- Implement phased evacuation

### Bottlenecks at Every Exit
**Cause**: Poor venue design or overcrowding
**Solution**:
- Increase exit capacities
- Add emergency exits
- Reduce max occupancy

---

## Keyboard Shortcuts

None currently implemented (future enhancement)

---

## Mobile Access

✅ Fully responsive design
✅ Works on tablets and phones
✅ Touch-friendly controls
✅ Auto-adjusts layout

---

## Data Privacy

- All data stored locally (browser localStorage)
- No server uploads
- No external API calls
- Clear browser cache to reset

---

## Support

For technical issues or questions:
- Check console for error messages
- Verify venue configuration is complete
- Ensure browser localStorage is enabled
- Contact DrishtiX support team

---

## Version History

**v1.0 (January 8, 2026)**
- Initial release
- 4 pre-configured scenarios
- Graph-based routing algorithm
- Local configuration storage
- Real-time metrics integration

---

## Future Enhancements (Roadmap)

- [ ] Custom scenario builder
- [ ] Historical scenario library
- [ ] Export simulation reports (PDF)
- [ ] Multi-language support
- [ ] Keyboard shortcuts
- [ ] Animation visualization
- [ ] Real-time recalculation
- [ ] Machine learning predictions
- [ ] Integration with dispatch system
- [ ] Mobile app (native)

---

## Feedback

We value your input! Share feedback on:
- Simulation accuracy
- UI/UX improvements
- Feature requests
- Bug reports

Contact: feedback@drishtiux.com
