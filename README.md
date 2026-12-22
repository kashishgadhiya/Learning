# N+1 query 

A small Express + Mongoose app to see the N+1 query problem and its fix side by side, for reads and for writes.

## Run

```bash
npm install
npm run db:up     # MongoDB in Docker on port 27018
npm run seed      # 5 hotels, 40 users, 300 reservations (random fake data)
npm start         # http://localhost:4000
```

Every query is printed in the server console (mongoose debug). Each response has `queryCount`, `timeMs`, `queries` and a `sample`.

## 1. Read

```bash
curl "http://localhost:4000/n-plus-one/read?mode=bad&size=10"    # 21 queries
curl "http://localhost:4000/n-plus-one/read?mode=good&size=10"   # 3 queries
```

| mode | What it does | Queries for N rows |
|---|---|---|
| `bad` | `findOne` for hotel and user inside the loop | 1 + 2N |
| `good` | collect ids/emails, `find({ $in })` once, look up in a `Map` | 3 |

## 2. Write

```bash
curl "http://localhost:4000/n-plus-one/write?mode=bad&size=10"   # 10 writes
curl "http://localhost:4000/n-plus-one/write?mode=good&size=10"  # 1 write
```

Each reservation gets its own `nights` (from its dates) and a `status` (`long-stay` / `short-stay`).

| mode | What it does | Writes for N rows |
|---|---|---|
| `bad` | `updateOne` for every reservation inside the loop | N |
| `good` | build all updates in the loop, send them in one `bulkWrite` | 1 |

If every row gets the **same** update, use one `updateMany` instead. The write demo resets `nights` and `status` before each run, so you can run it again and again.

## Files

- `controllers/readController.js` — read demo, bad and good in one function
- `controllers/writeController.js` — write demo, bad and good in one function
- `models/` — Hotel, User, Reservation
- `seed.js` — fills the DB with random data (`npm run seed` again to reset)
- `db.js` — connection (`MONGO_URL` to change it)

Stop the DB with `npm run db:down`.

## Summary

```
What:    DB call inside a loop → 1 + N queries
Spot:    read code (await + find in loop/helper) or count queries (debug / New Relic)
Fix:     reads  → $in + Map / $lookup / populate / move out / cache
         writes → bulkWrite / updateMany / insertMany
Check:   index on the batched field, chunk big lists
Skip:    when N is always tiny
```
# Learning
# Learning
