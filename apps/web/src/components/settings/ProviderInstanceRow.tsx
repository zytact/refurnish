import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProviderInstanceConfig } from "@t3tools/contracts/providerInstance";
import type { ServerProvider } from "@t3tools/contracts/server";
import { useGT, useMessages } from "gt-react";
import { ArrowUpCircleIcon, ChevronRightIcon, InfoIcon } from "lucide-react";

import { cn } from "../../lib/utils";
import {
  type ProjectOverrideControl,
  ProviderEnableControl,
  providerInstanceView,
  ProviderTitleIcon,
} from "./ProviderInstanceParts";

const DOT_CLASS_NAMES = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  muted: "bg-muted-foreground/50",
} as const;

/** A provider in the list: its version, whether it works, its switch, and the way into its step. */
export function ProviderInstanceRow({
  environmentId,
  instance,
  provider,
  projectOverride,
  isUpdateDispatching,
  readOnly,
  onOpen,
  onUpdate,
}: {
  readonly environmentId: EnvironmentId;
  readonly instance: ProviderInstanceConfig;
  readonly provider: ServerProvider | undefined;
  readonly projectOverride: ProjectOverrideControl | undefined;
  readonly isUpdateDispatching: boolean;
  readonly readOnly: boolean;
  readonly onOpen: () => void;
  readonly onUpdate: (next: ProviderInstanceConfig) => Promise<boolean>;
}) {
  const gt = useGT();
  const m = useMessages();
  const { name, enabled, tone, summary, version, versionLabel, hasCompatibilityWarning } =
    providerInstanceView({ instance, provider, projectOverride, isUpdateDispatching }, m);
  const versionWarning = version.problem !== null || hasCompatibilityWarning;
  const versionNotice = version.problem ?? version.advisory?.title;
  const VersionIcon =
    version.problem === null && version.advisory?.checkFailed ? InfoIcon : ArrowUpCircleIcon;

  return (
    <div
      data-slot="settings-row"
      className="group relative flex min-h-18 items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/25 sm:px-4"
    >
      <div
        className={cn(
          "pointer-events-none flex min-w-0 flex-1 items-start gap-3 text-left transition-opacity",
          !enabled && "opacity-60 group-hover:opacity-100",
        )}
      >
        <button
          type="button"
          className="pointer-events-auto absolute inset-0 cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          onClick={onOpen}
          aria-label={gt`Open ${{ provider: name }}`}
        />
        <ProviderTitleIcon instance={instance} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <span dir="auto" className="truncate text-sm font-medium text-foreground">
              {name}
            </span>
            {versionLabel ? (
              <code className="max-w-24 shrink-0 truncate text-xs text-muted-foreground">
                {versionLabel}
              </code>
            ) : null}
            {versionNotice ? (
              <>
                <VersionIcon
                  aria-hidden
                  className={cn(
                    "size-3.5 shrink-0",
                    versionWarning ? "text-warning" : "text-muted-foreground",
                  )}
                />
                <span className="sr-only">{versionNotice}</span>
              </>
            ) : null}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground/80">
            <span
              aria-hidden
              className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASS_NAMES[tone])}
            />
            <span aria-live="polite" className="min-w-0 truncate">
              {version.progress ?? summary.headline}
            </span>
          </span>
        </span>
      </div>
      <span className="pointer-events-none relative flex shrink-0 items-center gap-1 *:pointer-events-auto">
        <ProviderEnableControl
          environmentId={environmentId}
          instance={instance}
          projectOverride={projectOverride}
          readOnly={readOnly}
          onUpdate={onUpdate}
        />
        <ChevronRightIcon
          aria-hidden
          className="pointer-events-none! size-3.5 shrink-0 text-muted-foreground"
        />
      </span>
    </div>
  );
}
