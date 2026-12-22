const mongoose = require("mongoose");
const Hotel = require("../models/hotel");
const User = require("../models/user");
const Reservation = require("../models/reservation");

module.exports.nPlusOneRead = async (req, res) => {
  const mode = req.query.mode === "good" ? "good" : "bad";
  const size = Math.min(parseInt(req.query.size) || 10, 300);
  const queries = [];

  try {
    mongoose.set("debug", (collection, method, query) => {
      queries.push(`${collection}.${method}`);
      console.log(`[read][${mode}] #${queries.length} ${collection}.${method}`, JSON.stringify(query));
    });

    const startedAt = Date.now();

    // Query 1: the list
    const reservations = await Reservation
      .find({}, { reservationId: 1, hotelId: 1, emailId: 1, primaryEmailId: 1, pmsEmailId: 1 })
      .limit(size)
      .lean();

    if (mode === "bad") {
      // BAD: 2 DB queries for EVERY reservation, inside the loop
      await Promise.all(
        reservations.map(async (reservation) => {
          const emails = [reservation.emailId, reservation.primaryEmailId, reservation.pmsEmailId].filter(Boolean);

          const hotelData = await Hotel.findOne({ hotelId: reservation.hotelId }).lean();
          const userData = await User.findOne({
            email: { $not: /\+deleted$/i, $nin: ["", null] },
            primaryEmail: { $nin: ["", null] },
            $or: [{ email: { $in: emails } }, { primaryEmail: { $in: emails } }],
          }).lean();

          reservation.hotelName = hotelData?.hotelName ?? null;
          reservation.userEmail = userData?.email ?? null;
        })
      );
    } else {
      // GOOD: collect ids/emails, load all data ONCE, then loop with no DB calls
      const hotelIds = [...new Set(reservations.map((r) => r.hotelId))];
      const allEmails = [
        ...new Set(reservations.flatMap((r) => [r.emailId, r.primaryEmailId, r.pmsEmailId].filter(Boolean))),
      ];

      // Query 2 + Query 3 (run together)
      const [hotelList, userList] = await Promise.all([
        Hotel.find({ hotelId: { $in: hotelIds } }).lean(),
        allEmails.length
          ? User.find({
              email: { $not: /\+deleted$/i, $nin: ["", null] },
              primaryEmail: { $nin: ["", null] },
              $or: [{ email: { $in: allEmails } }, { primaryEmail: { $in: allEmails } }],
            }).lean()
          : [],
      ]);

      const hotelMap = new Map(hotelList.map((h) => [h.hotelId, h]));

      reservations.forEach((reservation) => {
        const emails = [reservation.emailId, reservation.primaryEmailId, reservation.pmsEmailId].filter(Boolean);

        const hotelData = hotelMap.get(reservation.hotelId);
        const userData = userList.find((u) => emails.includes(u.email) || emails.includes(u.primaryEmail));

        reservation.hotelName = hotelData?.hotelName ?? null;
        reservation.userEmail = userData?.email ?? null;
      });
    }

    const timeMs = Date.now() - startedAt;
    mongoose.set("debug", false);

    return res.status(200).json({
      mode,
      reservationsCount: reservations.length,
      queryCount: queries.length,
      timeMs,
      queries,
      sample: reservations.slice(0, 3),
    });
  } catch (err) {
    mongoose.set("debug", false);
    console.log({ err });
    return res.status(500).json({ status: false, message: err.message });
  }
};
