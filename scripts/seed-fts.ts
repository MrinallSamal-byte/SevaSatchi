import { rebuildFts } from "../src/lib/fts";

rebuildFts()
  .then(() => {
    console.log("FTS index built successfully");
    process.exit(0);
  })
  .catch((err) => {
    console.error("FTS rebuild failed:", err);
    process.exit(1);
  });
