/** A random whole-degree rotation in [-range, range], so new items look hand-placed */
export const randomTilt = (range) => Math.floor(Math.random() * (range * 2 + 1)) - range
