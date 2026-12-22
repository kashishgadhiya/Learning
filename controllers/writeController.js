const mongoose = require("mongoose");
const Reservation = require("../models/reservation");

module.exports.nPlusOneWrite = async (req, res) => {
  const mode = req.query.mode === "good" ? "good" : "bad";
  const size = Math.min(parseInt(req.query.size) || 10, 300);
  const queries = [];

  try {
    const reservations = await Reservation.find({}, { arrivalDate: 1, departureDate: 1 }).limit(size).lean();
    const ids = reservations.map((r) => r._id);

    // Reset the fields first, so every run starts from the same state (not counted)
    await Reservation.updateMany({ _id: { $in: ids } }, { $unset: { nights: "", status: "" } });

    mongoose.set("debug", (collection, method, query) => {
      queries.push(`${collection}.${method}`);
      console.log(`[write][${mode}] #${queries.length} ${collection}.${method}`, JSON.stringify(query));
    });

    const startedAt = Date.now();

    if (mode === "bad") {
      // BAD: 1 DB write for EVERY reservation, inside the loop
      await Promise.all(
        reservations.map(async (reservation) => {
          const nights = Math.round((reservation.departureDate - reservation.arrivalDate) / 86400000);

          await Reservation.updateOne(
            { _id: reservation._id },
            { $set: { nights, status: nights > 3 ? "long-stay" : "short-stay" } }
          );
        })
      );
    } else {
      // GOOD: build all the updates in the loop (no DB calls), then send them in ONE bulkWrite
      const operations = reservations.map((reservation) => {
        const nights = Math.round((reservation.departureDate - reservation.arrivalDate) / 86400000);

        return {
          updateOne: {
            filter: { _id: reservation._id },
            update: { $set: { nights, status: nights > 3 ? "long-stay" : "short-stay" } },
          },
        };
      });

      if (operations.length) await Reservation.bulkWrite(operations);

      // If every reservation got the SAME update, one updateMany would be enough:
      // await Reservation.updateMany({ _id: { $in: ids } }, { $set: { status: "checked" } });
    }

    const timeMs = Date.now() - startedAt;
    mongoose.set("debug", false);

    const sample = await Reservation.find({ _id: { $in: ids.slice(0, 3) } }, { reservationId: 1, nights: 1, status: 1 }).lean();

    return res.status(200).json({
      mode,
      reservationsCount: reservations.length,
      queryCount: queries.length,
      timeMs,
      queries,
      sample,
    });
  } catch (err) {
    mongoose.set("debug", false);
    console.log({ err });
    return res.status(500).json({ status: false, message: err.message });
  }
};
