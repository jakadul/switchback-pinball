// THE BALL HAULS A TRAIN — SWITCHBACK's signature rule. Every ramp the ball climbs couples one more
// freight car behind it (up to eight), and each new car is worth more than the last: car 1 carries
// 40,000 of cargo, car 6 carries 240,000. The train rides behind the ball on the table. Deliver it
// into the Roundhouse and the whole load pays out at the live steam multiplier; let the ball drain
// with cars in tow and the train runs away down the gorge and the load is lost. So every ramp is a
// choice: couple one more car for a bigger load, or turn for the Roundhouse and bank what you haul.

export const FREIGHT = Object.freeze({
  maxCars: 8,
  cargoPerCarStep: 40_000, // car k carries k x 40,000
  cargoNames: Object.freeze(['COAL', 'TIMBER', 'MAIL', 'SALT', 'IRON', 'GRAIN', 'GOLD', 'POWDER']),
  // Car liveries in train order (crimson, green, blue, amber, repeating): the 3D cars and the HUD agree.
  livery: Object.freeze(['#c41e2c', '#1d8a4a', '#2456b8', '#d98a12']),
});

/** The cargo value of a consist of `cars` cars (car k carries k x the step). */
export function cargoForCars(cars) {
  return (FREIGHT.cargoPerCarStep * cars * (cars + 1)) / 2;
}

export function createFreightConsist() {
  const state = {
    cars: 0,
    cargo: 0,
    deliveries: 0,
    carsDelivered: 0,
    deliveredTotal: 0,
    bestDelivery: 0,
    runaways: 0,
    carsLost: 0,
    cargoLost: 0,
    longestConsist: 0,
    lastDelivery: null,
    lastRunaway: null,
  };

  return {
    /** A ramp was made: couple one more car (if there is room). */
    couple(rampId) {
      if (state.cars >= FREIGHT.maxCars) return { coupled: false, cars: state.cars, cargo: state.cargo, full: true };
      state.cars += 1;
      state.cargo = cargoForCars(state.cars);
      state.longestConsist = Math.max(state.longestConsist, state.cars);
      return {
        coupled: true,
        rampId,
        cars: state.cars,
        cargo: state.cargo,
        carCargo: FREIGHT.cargoPerCarStep * state.cars,
        cargoName: FREIGHT.cargoNames[state.cars - 1],
        full: state.cars >= FREIGHT.maxCars,
      };
    },

    /** The ball entered the Roundhouse: the whole consist is delivered at the live steam multiplier. */
    deliver(steamMultiplier = 1) {
      if (state.cars === 0) return null;
      const points = state.cargo * steamMultiplier;
      const res = { cars: state.cars, cargo: state.cargo, steamMultiplier, points };
      state.deliveries += 1;
      state.carsDelivered += state.cars;
      state.deliveredTotal += points;
      state.bestDelivery = Math.max(state.bestDelivery, points);
      state.lastDelivery = res;
      state.cars = 0;
      state.cargo = 0;
      return res;
    },

    /** The ball drained for good with cars in tow: the train runs away and its load is lost. */
    runaway(ballNumber = 0, steamMultiplier = 1) {
      if (state.cars === 0) return null;
      const res = { cars: state.cars, cargo: state.cargo, ballNumber, unpaid: state.cargo * steamMultiplier };
      state.runaways += 1;
      state.carsLost += state.cars;
      state.cargoLost += res.unpaid;
      state.lastRunaway = res;
      state.cars = 0;
      state.cargo = 0;
      return res;
    },

    snapshot() {
      return { ...state, maxCars: FREIGHT.maxCars, nextCarCargo: state.cars < FREIGHT.maxCars ? FREIGHT.cargoPerCarStep * (state.cars + 1) : 0 };
    },

    resetAll() {
      Object.assign(state, {
        cars: 0, cargo: 0, deliveries: 0, carsDelivered: 0, deliveredTotal: 0, bestDelivery: 0,
        runaways: 0, carsLost: 0, cargoLost: 0, longestConsist: 0, lastDelivery: null, lastRunaway: null,
      });
    },
  };
}
