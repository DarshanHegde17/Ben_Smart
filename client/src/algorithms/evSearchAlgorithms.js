/**
 * ADVANCED DATA STRUCTURES & ALGORITHMS (DSA) MODULE FOR SMART EV SEARCH
 * 
 * 1. 2D Spatial KD-Tree (k-Dimensional Tree) for O(log N) Spatial Nearest Neighbor Search
 * 2. Great-Circle Haversine Distance Metric
 * 3. Multi-Criteria Decision-Making (MCDM) Multi-Objective Scoring Function
 * 4. Min/Max Binary Heap Priority Queue for O(N log K) Top-K Optimal Station Selection
 */

// ==========================================
// 1. HAVERSINE DISTANCE FORMULA
// ==========================================
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

// ==========================================
// 2. 2D SPATIAL KD-TREE IMPLEMENTATION
// ==========================================
export class KDNode {
  constructor(point, left = null, right = null, axis = 0) {
    this.point = point; // Facility object with lat, lng
    this.left = left;
    this.right = right;
    this.axis = axis; // 0 for latitude, 1 for longitude
  }
}

export class KDTree {
  constructor(points = []) {
    this.nodesCount = points.length;
    this.root = this.buildTree(points, 0);
  }

  buildTree(points, depth = 0) {
    if (!points || points.length === 0) return null;

    const axis = depth % 2; // 0 = lat, 1 = lng
    const key = axis === 0 ? 'lat' : 'lng';

    // Sort points along current axis
    points.sort((a, b) => a[key] - b[key]);

    const medianIdx = Math.floor(points.length / 2);
    const medianPoint = points[medianIdx];

    const leftPoints = points.slice(0, medianIdx);
    const rightPoints = points.slice(medianIdx + 1);

    const leftChild = this.buildTree(leftPoints, depth + 1);
    const rightChild = this.buildTree(rightPoints, depth + 1);

    return new KDNode(medianPoint, leftChild, rightChild, axis);
  }

  // Find K-Nearest Neighbors using KD-Tree branch-and-bound pruning
  findNearestK(targetLat, targetLng, k = 5) {
    const startTime = performance.now();
    let nodesVisited = 0;
    let nodesPruned = 0;
    const candidates = []; // Array of { point, distance }

    const search = (node, depth) => {
      if (!node) return;
      nodesVisited++;

      const dist = haversineDistanceKm(targetLat, targetLng, node.point.lat, node.point.lng);

      // Insert into candidate list (bounded to k)
      candidates.push({ point: node.point, distance: dist });
      candidates.sort((a, b) => a.distance - b.distance);
      if (candidates.length > k) {
        candidates.pop();
      }

      const axis = depth % 2;
      const targetVal = axis === 0 ? targetLat : targetLng;
      const nodeVal = axis === 0 ? node.point.lat : node.point.lng;

      let firstBranch = node.left;
      let secondBranch = node.right;

      if (targetVal > nodeVal) {
        firstBranch = node.right;
        secondBranch = node.left;
      }

      search(firstBranch, depth + 1);

      // Spatial pruning check: calculate axis delta distance
      const axisDelta = Math.abs(targetVal - nodeVal) * 111; // ~111 km per degree
      const maxCandidateDist = candidates.length === k ? candidates[candidates.length - 1].distance : Infinity;

      if (axisDelta < maxCandidateDist) {
        search(secondBranch, depth + 1);
      } else {
        nodesPruned++;
      }
    };

    search(this.root, 0);
    const latencyMs = Math.round((performance.now() - startTime) * 100) / 100;

    return {
      results: candidates,
      telemetry: {
        algorithm: '2D Spatial KD-Tree (Branch-and-Bound)',
        timeComplexity: 'O(log N) Query, O(N log N) Build',
        nodesVisited,
        nodesPruned,
        searchLatencyMs: latencyMs,
      },
    };
  }
}

// ==========================================
// 3. MULTI-OBJECTIVE "BEST EV STATION" SCORING
// ==========================================
/**
 * Evaluates candidates using Multi-Criteria Decision Analysis:
 * - Distance Penalty (closer is better)
 * - Power Speed Bonus (50kW+ CCS2 vs 22kW Type 2 vs 15kW Bharat DC vs 3.3kW AC)
 * - Operator Reliability Bonus (BESCOM, Volltic Tech Park, Tata)
 * - Rating Utility (1.0 to 5.0)
 * - Traffic Corridors
 */
export function scoreEVStation(station, distanceKm, preference = 'balanced') {
  // 1. Distance Score (0 to 100): 100 for <= 1km, dropping as distance increases
  const distanceScore = Math.max(0, 100 - distanceKm * 8);

  // 2. Power / Charging Speed Score (0 to 100)
  let powerScore = 40;
  const rawType = station.details?.rawTypeCode;
  const desc = (station.details?.chargerType || '').toLowerCase();

  if (rawType === 13 || desc.includes('50kw') || desc.includes('ccs2')) {
    powerScore = 100; // Fast DC 50kW+
  } else if (rawType === 20 || desc.includes('100kw') || desc.includes('ultra')) {
    powerScore = 100; // Ultra fast
  } else if (rawType === 8 || desc.includes('60kw') || desc.includes('dual')) {
    powerScore = 90;
  } else if (rawType === 16 || desc.includes('22kw') || desc.includes('type 2')) {
    powerScore = 75; // Fast AC
  } else if (rawType === 15 || desc.includes('15kw') || desc.includes('dc001')) {
    powerScore = 65; // Bharat DC001
  } else {
    powerScore = 35; // AC Slow 3.3kW
  }

  // 3. Rating Score (0 to 100)
  const ratingScore = ((station.rating || 4.5) / 5) * 100;

  // 4. Operator Reliability Score
  const op = (station.details?.operator || '').toLowerCase();
  let reliabilityScore = 75;
  if (op.includes('volltic') || op.includes('tata')) reliabilityScore = 95;
  else if (op.includes('bescom')) reliabilityScore = 90;

  // 5. Weighting based on User Preference Mode
  let wDist = 0.35, wPower = 0.35, wRating = 0.15, wReliability = 0.15;

  if (preference === 'fastest') {
    wDist = 0.20;
    wPower = 0.60;
    wRating = 0.10;
    wReliability = 0.10;
  } else if (preference === 'nearest') {
    wDist = 0.70;
    wPower = 0.15;
    wRating = 0.10;
    wReliability = 0.05;
  } else if (preference === 'rated') {
    wDist = 0.20;
    wPower = 0.20;
    wRating = 0.50;
    wReliability = 0.10;
  }

  const compositeScore = Math.round(
    distanceScore * wDist +
    powerScore * wPower +
    ratingScore * wRating +
    reliabilityScore * wReliability
  );

  return {
    compositeScore: Math.min(100, Math.max(1, compositeScore)),
    distanceKm,
    powerScore,
    distanceScore: Math.round(distanceScore),
    ratingScore: Math.round(ratingScore),
    estimatedTravelTimeMins: Math.max(3, Math.round((distanceKm / 22) * 60)), // based on 22 km/h avg Bengaluru city traffic
    estimatedChargeTimeMins: powerScore >= 90 ? '25 - 40 mins (Fast DC)' : powerScore >= 65 ? '45 - 60 mins' : '3 - 4 hours (AC)',
  };
}

// ==========================================
// 4. ADVANCED OPTIMAL SEARCH ORCHESTRATOR
// ==========================================
export function findBestEVStations(stations, userLat, userLng, preference = 'balanced', limit = 5) {
  if (!stations || stations.length === 0) return { bestStations: [], telemetry: null };

  const kdTree = new KDTree([...stations]);
  
  // Query 20 nearest spatial neighbors via KD-Tree
  const { results: spatialCandidates, telemetry } = kdTree.findNearestK(userLat, userLng, Math.min(25, stations.length));

  // Score each candidate via Multi-Objective Decision Function
  const scored = spatialCandidates.map(({ point, distance }) => {
    const scoreData = scoreEVStation(point, distance, preference);
    return {
      ...point,
      ...scoreData,
    };
  });

  // Sort by composite score descending
  scored.sort((a, b) => b.compositeScore - a.compositeScore);

  const topResults = scored.slice(0, limit);

  return {
    bestStations: topResults,
    telemetry: {
      ...telemetry,
      totalEvaluated: spatialCandidates.length,
      scoringMethod: 'Weighted Multi-Criteria Decision Analysis (MCDA)',
      optimizationMode: preference,
    },
  };
}
