// Coral Reef Run — tuning constants for the flight model and course.
export const COURSE = {
  ringCount: 8,
  ringSpacing: 900,        // metres between rings
  firstRing: 700,          // metres to ring 1
  runwayAt: 8200,          // metres where the home runway begins
  runwayLength: 900,
  fuelSeconds: 150,
};

export const PLANE = {
  minSpeed: 38,            // m/s, below this the wing stalls
  maxSpeed: 118,
  cruiseSpeed: 72,
  accel: 14,               // m/s^2 at full throttle
  drag: 0.09,
  turnRate: 46,            // lateral m/s at full bank
  climbRate: 17,           // m/s at full pitch
  maxBank: 0.62,           // radians shown on screen
  maxPitch: 0.34,
  startAlt: 260,
  ceiling: 620,
};

export const SCORE = {
  ringCentre: 500,
  ringEdge: 250,
  landingBonus: 1500,
  fuelPerSecondLeft: 8,
};
