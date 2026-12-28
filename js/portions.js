// The one table of everything the player can eat or drink: price, food, health, water. A small bite is a little, a full plate of rice or kottu fills the whole bar.
export const MEAL = {
  // shops, and the bag
  water: [70, 0, 0, 70], soda: [90, 5, 0, 45], juice: [80, 10, 6, 50], biscuit: [60, 12], bun: [70, 25], fruit: [90, 20, 12, 20], cake: [120, 35, 3], packet: [200, 100, 6, 15], kottu: [220, 100, 6], cheese: [300, 100, 15, 10], syrup: [120, 0, 40], balm: [60, 0, 15],
  // the tea shop and the wadiya
  plain: [40, 5, 2, 35], milk: [100, 20, 6, 40], wade: [120, 40, 4], fishbun: [100, 35, 4], coconut: [150, 15, 12, 100],
  // the seller on the bus, the clay pots, a rub at the salon
  tray: [40, 14], pot: [0, 0, 0, 60], massage: [100, 0, 30],
  // from friends: a treat at home, tea out together, the cake at Christmas
  feast: [0, 100, 100, 100], outing: [0, 15, 0, 20], treat: [0, 35, 10, 10],
};
