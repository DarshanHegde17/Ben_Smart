import { haversineDistanceKm } from './evSearchAlgorithms';

export function recommendNearestFacilities(facilities = [], userLocation, preferredTypes = [], limit = 5) {
  if (
    !Number.isFinite(userLocation?.lat) ||
    !Number.isFinite(userLocation?.lng) ||
    preferredTypes.length === 0
  ) return [];

  const allowedTypes = new Set(preferredTypes);
  return facilities
    .filter((facility) => (
      Number.isFinite(facility.lat) &&
      Number.isFinite(facility.lng) &&
      allowedTypes.has(facility.type)
    ))
    .map((facility) => ({
      ...facility,
      distanceKm: haversineDistanceKm(
        userLocation.lat,
        userLocation.lng,
        facility.lat,
        facility.lng
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, Math.max(0, limit));
}

function squaredDistance(first, second, longitudeScale) {
  const longitudeDifference = (first.lng - second.lng) * longitudeScale;
  const latitudeDifference = first.lat - second.lat;
  return longitudeDifference ** 2 + latitudeDifference ** 2;
}

function getApproximateArea(latitude, longitude, areaCounts) {
  const genericAreas = new Set(['bengaluru', 'bangalore', 'bengaluru central', 'central bengaluru']);
  const specificArea = [...areaCounts.entries()]
    .filter(([area]) => !genericAreas.has(area.trim().toLowerCase()))
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  if (specificArea) return specificArea;

  const northSouth = latitude > 13.005 ? 'North' : latitude < 12.935 ? 'South' : '';
  const eastWest = longitude > 77.635 ? 'East' : longitude < 77.555 ? 'West' : '';
  const region = northSouth && eastWest
    ? `${northSouth}${eastWest.toLowerCase()}`
    : northSouth || eastWest;
  return region ? `Approx. ${region} Bengaluru` : 'Approx. Central Bengaluru';
}

export function clusterFacilityLocations(facilities = [], clusterCount = 5, maxIterations = 30) {
  const points = facilities
    .filter((facility) => Number.isFinite(facility.lat) && Number.isFinite(facility.lng))
    .map((facility) => ({
      facility,
      lat: facility.lat,
      lng: facility.lng,
    }))
    .sort((a, b) => a.lat - b.lat || a.lng - b.lng || a.facility.name.localeCompare(b.facility.name));

  if (points.length === 0) return [];

  const count = Math.min(Math.max(1, Math.floor(clusterCount)), points.length);
  const meanLatitude = points.reduce((sum, point) => sum + point.lat, 0) / points.length;
  const longitudeScale = Math.cos((meanLatitude * Math.PI) / 180);
  const centers = [points[0]];

  while (centers.length < count) {
    let farthestPoint = points[0];
    let farthestDistance = -1;

    for (const point of points) {
      const nearestCenterDistance = Math.min(
        ...centers.map((center) => squaredDistance(point, center, longitudeScale))
      );
      if (nearestCenterDistance > farthestDistance) {
        farthestDistance = nearestCenterDistance;
        farthestPoint = point;
      }
    }

    centers.push(farthestPoint);
  }

  let groups = [];
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    groups = Array.from({ length: count }, () => []);
    for (const point of points) {
      let nearestCenter = 0;
      let nearestDistance = Infinity;
      centers.forEach((center, index) => {
        const distance = squaredDistance(point, center, longitudeScale);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestCenter = index;
        }
      });
      groups[nearestCenter].push(point);
    }

    let largestShift = 0;
    groups.forEach((group, index) => {
      if (group.length === 0) return;
      const nextCenter = {
        lat: group.reduce((sum, point) => sum + point.lat, 0) / group.length,
        lng: group.reduce((sum, point) => sum + point.lng, 0) / group.length,
      };
      largestShift = Math.max(
        largestShift,
        squaredDistance(centers[index], nextCenter, longitudeScale)
      );
      centers[index] = nextCenter;
    });

    if (largestShift < 1e-10) break;
  }

  return groups
    .map((group, index) => ({ group, index }))
    .filter(({ group }) => group.length > 0)
    .map(({ group, index }) => {
      const areaCounts = new Map();
      const typeCounts = new Map();
      for (const point of group) {
        const area = point.facility.area || 'Bengaluru';
        areaCounts.set(area, (areaCounts.get(area) || 0) + 1);
        typeCounts.set(point.facility.type, (typeCounts.get(point.facility.type) || 0) + 1);
      }

      const center = centers[index];
      return {
        id: index,
        count: group.length,
        area: getApproximateArea(center.lat, center.lng, areaCounts),
        types: [...typeCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([type, typeCount]) => ({ type, count: typeCount })),
        latitude: center.lat,
        longitude: center.lng,
      };
    })
    .sort((a, b) => b.count - a.count);
}
