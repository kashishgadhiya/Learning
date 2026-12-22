const mongoose = require("mongoose");
const { connectDB } = require("./db");
const Hotel = require("./models/hotel");
const User = require("./models/user");
const Reservation = require("./models/reservation");

const HOTEL_COUNT = 5;
const USER_COUNT = 40;
const RESERVATION_COUNT = 300;

const FIRST_NAMES = ["Alex", "Sam", "Jordan", "Taylor", "Casey", "Riley", "Morgan", "Jamie", "Avery", "Quinn"];
const LAST_NAMES = ["Stone", "Rivers", "Hill", "Brooks", "Lake", "Fields", "Woods", "Gray", "Hart", "Reed"];
const CITIES = ["Lakeview", "Hillside", "Bayport", "Greenfield", "Riverton"];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const seed = async () => {
  await connectDB();

  await Promise.all([Hotel.deleteMany({}), User.deleteMany({}), Reservation.deleteMany({})]);

  const hotels = Array.from({ length: HOTEL_COUNT }, (_, i) => ({
    hotelId: `hotel-${i + 1}`,
    hotelName: `Demo Hotel ${i + 1}`,
    city: CITIES[i % CITIES.length],
  }));

  const users = Array.from({ length: USER_COUNT }, (_, i) => {
    const email = `guest${i + 1}@example.com`;
    const isDeleted = i % 10 === 9;
    return {
      email: isDeleted ? `${email}+deleted` : email,
      primaryEmail: email,
      firstName: pick(FIRST_NAMES),
      lastName: pick(LAST_NAMES),
      isLoyaltyApply: Math.random() < 0.5,
    };
  });

  const reservations = Array.from({ length: RESERVATION_COUNT }, (_, i) => {
    const email = `guest${Math.floor(Math.random() * USER_COUNT) + 1}@example.com`;
    const arrivalDate = new Date(Date.now() + Math.floor(Math.random() * 30) * 86400000);
    return {
      reservationId: `RES-${String(i + 1).padStart(5, "0")}`,
      hotelId: pick(hotels).hotelId,
      emailId: email,
      primaryEmailId: email,
      pmsEmailId: Math.random() < 0.5 ? email : "",
      arrivalDate,
      departureDate: new Date(arrivalDate.getTime() + (Math.floor(Math.random() * 5) + 1) * 86400000),
    };
  });

  await Hotel.insertMany(hotels);
  await User.insertMany(users);
  await Reservation.insertMany(reservations);

  console.log(`Seeded ${hotels.length} hotels, ${users.length} users, ${reservations.length} reservations`);
  await mongoose.disconnect();
};

seed().catch(async (err) => {
  console.log({ err });
  await mongoose.disconnect();
  process.exit(1);
});
