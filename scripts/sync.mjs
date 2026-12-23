import { openDB, repo, parseData } from "../db.mjs";
import fs from "node:fs";
const db = openDB();
const data = process.argv[2]
  ? parseData(fs.readFileSync(process.argv[2], "utf8"))
  : await repo();
console.log(db.ingest("real", data, "lolCountingPage"));
if (data.warning) console.warn(data.warning);
db.db.close();
