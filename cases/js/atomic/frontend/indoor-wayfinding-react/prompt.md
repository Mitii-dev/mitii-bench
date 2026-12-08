# Indoor Wayfinding Map Editor

Build a React-based indoor wayfinding editor that manages points of interest (POIs) and finds routes between them across connected floor plans.

## Core requirements

### 1. Floor plans

- Provide two selectable floors: Floor 1 and Floor 2.
- Display the active floor as a simple indoor map containing named navigation nodes.
- Each node must have a stable ID, floor ID, label, and map position.
- Show connections between neighboring nodes.
- Clearly distinguish vertical connectors such as elevators and stairs.

### 2. Points of interest

- Display the existing POIs in a list.
- Each POI must have a name, category, and associated navigation node.
- Allow users to add a POI by entering its name, selecting a category, and choosing an available node.
- Prevent empty names, duplicate POI names, and assigning multiple POIs to the same node.
- Display the POIs on their corresponding floor maps.
- Selecting a POI in the list should identify its floor and node.

Use these categories:

- Entrance
- Restroom
- Food
- Office
- Meeting Room
- Other

### 3. Route planning

- Provide start and destination selectors populated from the POI list.
- Provide an accessible-route option, enabled by default.
- Find a route through the connected floor-plan graph.
- A route may cross floors through vertical connectors.
- When accessible routing is enabled, exclude stairs and use accessible connectors such as elevators.
- When accessible routing is disabled, stairs may be used.
- If no valid route exists, show a clear no-route message.
- Do not include the starting node as a route step after the starting location.

### 4. Route result

Display:

- The ordered navigation steps.
- The floor associated with each step.
- Any vertical connector used to change floors.
- The total number of navigation steps.
- Whether the route is accessible.

Highlight route nodes on the relevant floor map. Switching floors must show the corresponding part of the active route.

### 5. Sample floor-plan data

Use deterministic local data with these navigation nodes.

**Floor 1**

| Node ID | Label         | Position |
| ------- | ------------- | -------- |
| F1-L    | Lobby         | (0, 0)   |
| F1-A    | Main Corridor | (1, 0)   |
| F1-C    | Cafe          | (2, 0)   |
| F1-S    | Stairwell     | (0, 1)   |
| F1-E    | Elevator      | (1, 1)   |
| F1-R    | Restroom      | (2, 1)   |

**Floor 2**

| Node ID | Label          | Position |
| ------- | -------------- | -------- |
| F2-M    | Meeting Room   | (0, 0)   |
| F2-B    | Upper Corridor | (1, 0)   |
| F2-O    | Office         | (2, 0)   |
| F2-S    | Stairwell      | (0, 1)   |
| F2-E    | Elevator       | (1, 1)   |
| F2-R    | Restroom       | (2, 1)   |

Connect horizontally and vertically adjacent nodes on each floor.

Add these vertical connections:

- F1-E to F2-E: elevator, accessible.
- F1-S to F2-S: stairs, not accessible.

### 6. Initial points of interest

Provide these initial POIs:

| Name                  | Category     | Node |
| --------------------- | ------------ | ---- |
| Main Entrance         | Entrance     | F1-L |
| Cafe                  | Food         | F1-C |
| First Floor Restroom  | Restroom     | F1-R |
| Meeting Room          | Meeting Room | F2-M |
| Office                | Office       | F2-O |
| Second Floor Restroom | Restroom     | F2-R |

### 7. Required test IDs

Use these exact `data-testid` values:

- `indoor-wayfinding-editor`
- `floor-selector`
- `floor-map`
- `map-node`
- `poi-form`
- `poi-name`
- `poi-category`
- `poi-node`
- `add-poi`
- `poi-list`
- `poi-item`
- `route-start`
- `route-destination`
- `accessible-route`
- `find-route`
- `route-result`
- `route-step`
- `route-summary`
- `route-error`

## Implementation constraints

- Implement the complete interface in `src/App.jsx`.
- Use React state and local sample data.
- Keep styling inside the component using inline styles.
- Do not use external map APIs, network requests, or additional packages.
- Keep route calculations deterministic.
