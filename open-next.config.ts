// open-next.config.ts — OpenNext Cloudflare adapter configuration
// See https://opennext.js.org/cloudflare for details

import type { OpenNextConfig } from "@opennextjs/cloudflare";

const config: OpenNextConfig = {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      // Use the default in-memory tag cache (no KV/D1 needed for now)
      tagCache: "dummy",
      incrementalCache: "dummy",
      queue: "dummy",
    },
  },
};

export default config;
