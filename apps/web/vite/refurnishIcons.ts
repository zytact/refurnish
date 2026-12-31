import * as NodeURL from "node:url";

import type { Plugin } from "vite-plus";

const ORIGINAL_LUCIDE_IMPORTERS =
  /[/\\]src[/\\](?:classicIcons\.tsx|lib[/\\]lucideIconByName\.ts|components[/\\]wrapped[/\\][^?]+)(?:\?|$)/;

export function refurnishIconsPlugin(): Plugin {
  const classicIcons = new URL("../src/classicIcons.tsx", import.meta.url);
  return {
    name: "refurnish:icons",
    enforce: "pre",
    resolveId(source, importer) {
      if (source !== "lucide-react" || !importer) return null;
      if (/[/\\]node_modules[/\\]/.test(importer) || ORIGINAL_LUCIDE_IMPORTERS.test(importer))
        return null;
      return this.resolve(NodeURL.fileURLToPath(classicIcons), importer, { skipSelf: true });
    },
  };
}
