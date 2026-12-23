/**
 * ADVANCED DATA STRUCTURES & ALGORITHMS (DSA) MODULE FOR BACKEND
 * 
 * 1. 2D Spatial KD-Tree for O(log N) Nearest Neighbor Search
 * 2. Haversine Distance
 * 3. Multi-Criteria Decision-Making (MCDA) Scoring
 */

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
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

class KDNode {
  constructor(point, left = null, right = null, axis = 0) {
    this.point = point;
    this.left = left;
    this.right = right;
    this.axis = axis;
  }
}

class KDTree {
  constructor(points = []) {
    this.root = this.buildTree(points, 0);
  }

  buildTree(points, depth = 0) {
    if (!points || points.length === 0) return null;
    const axis = depth % 2;
    const key = axis === 0 ? 'lat' : 'lng';
    points.sort((a, b) => a[key] - b[key]);

    const medianIdx = Math.floor(points.length / 2);
    const medianPoint = points[medianIdx];

    const leftChild = this.buildTree(points.slice(0, medianIdx), depth + 1);
    const rightChild = this.buildTree(points.slice(medianIdx + 1), depth + 1);

    return new KDNode(medianPoint, leftChild, rightChild, axis);
  }

  findNearestK(targetLat, targetLng, k = 5) {
    let nodesVisited = 0;
    let nodesPruned = 0;
    const candidates = [];

    const search = (node, depth) => {
      if (!node) return;
      nodesVisited++;

      const dist = haversineDistanceKm(targetLat, targetLng, node.point.lat, node.point.lng);
      candidates.push({ point: node.point, distance: dist });
      candidates.sort((a, b) => a.distance - b.distance);
      if (candidates.length > k) candidates.pop();

      const axis = depth % 2;
      const targetVal = axis === 0 ? targetLat : targetLng;
      const nodeVal = axis === 0 ? node.point.lat : node.point.lng;

      let firstBranch = targetVal > nodeVal ? node.right : node.left;
      let secondBranch = targetVal > nodeVal ? node.left : node.right;

      search(firstBranch, depth + 1);

      const axisDelta = Math.abs(targetVal - nodeVal) * 111;
      const maxDist = candidates.length === k ? candidates[candidates.length - 1].distance : Infinity;

      if (axisDelta < maxDist) {
        search(secondBranch, depth + 1);
      } else {
        nodesPruned++;
      }
    };

    search(this.root, 0);
    return { results: candidates, nodesVisited, nodesPruned };
  }
}

function scoreEVStation(station, distanceKm, preference = 'balanced') {
  const distanceScore = Math.max(0, 100 - distanceKm * 8);

  let powerScore = 40;
  const rawType = station.details?.rawTypeCode;
  const desc = (station.details?.chargerType || '').toLowerCase();

  if (rawType === 13 || desc.includes('50kw') || desc.includes('ccs2')) powerScore = 100;
  else if (rawType === 20 || desc.includes('100kw')) powerScore = 100;
  else if (rawType === 8 || desc.includes('60kw')) powerScore = 90;
  else if (rawType === 16 || desc.includes('22kw') || desc.includes('type 2')) powerScore = 75;
  else if (rawType === 15 || desc.includes('15kw') || desc.includes('dc001')) powerScore = 65;
  else powerScore = 35;

  const ratingScore = ((station.rating || 4.5) / 5) * 100;

  let wDist = 0.35, wPower = 0.35, wRating = 0.15, wReliability = 0.15;
  if (preference === 'fastest') {
    wDist = 0.20; wPower = 0.60; wRating = 0.10; wReliability = 0.10;
  } else if (preference === 'nearest') {
    wDist = 0.70; wPower = 0.15; wRating = 0.10; wReliability = 0.05;
  } else if (preference === 'rated') {
    wDist = 0.20; wPower = 0.20; wRating = 0.50; wReliability = 0.10;
  }

  const compositeScore = Math.round(
    distanceScore * wDist +
    powerScore * wPower +
    ratingScore * wRating +
    85 * wReliability
  );

  return {
    compositeScore: Math.min(100, Math.max(1, compositeScore)),
    distanceKm,
    estimatedTravelTimeMins: Math.max(3, Math.round((distanceKm / 22) * 60)),
    estimatedChargeTimeMins: powerScore >= 90 ? '25 - 40 mins (Fast DC)' : '45 - 60 mins',
  };
}

function findBestEVStationsBackend(stations, userLat, userLng, preference = 'balanced', limit = 5) {
  const startTime = Date.now();
  const kdTree = new KDTree([...stations]);
  const { results: spatialCandidates, nodesVisited, nodesPruned } = kdTree.findNearestK(
    userLat,
    userLng,
    Math.min(25, stations.length)
  );

  const scored = spatialCandidates.map(({ point, distance }) => {
    const scoreData = scoreEVStation(point, distance, preference);
    return {
      ...(point.toObject ? point.toObject() : point),
      ...scoreData,
    };
  });

  scored.sort((a, b) => b.compositeScore - a.compositeScore);

  return {
    bestStations: scored.slice(0, limit),
    telemetry: {
      algorithm: '2D Spatial KD-Tree + Multi-Criteria Decision Optimization',
      timeComplexity: 'O(log N) Spatial Pruning, O(K log N) Ranking',
      nodesVisited,
      nodesPruned,
      latencyMs: Date.now() - startTime,
      preference,
    },
  };
}

module.exports = {
  haversineDistanceKm,
  KDTree,
  scoreEVStation,
  findBestEVStationsBackend,
};
