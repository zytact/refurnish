import { formatProviderSkillDisplayName } from "@t3tools/shared/inlineSkills";
import type { ComposerPathSearchTarget } from "@t3tools/client-runtime/state/threads";
import {
  resolveProviderSkillSourceKind,
  type ProviderSkillSourceKind,
} from "@t3tools/client-runtime/providerSkills";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { PullRequestContextMetadata } from "@t3tools/contracts/composerContext";
import type { EnvironmentMachineKind, ScopedThreadRef } from "@t3tools/contracts/environment";
import type { ProjectEntry } from "@t3tools/contracts/project";
import type { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import type { ServerProviderSkill, ServerProviderSlashCommand } from "@t3tools/contracts/server";
import { MessagesSquareIcon } from "lucide-react";
import { LegendList } from "@legendapp/list/react";
import { msg, useGT, useMessages, type Msg } from "gt-react";
import {
  type ComponentProps,
  memo,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useStore } from "zustand";

import { type ComposerSlashCommand, type ComposerTriggerKind } from "../../composer-logic";
import { observeResize } from "~/lib/observeResize";
import { cn } from "~/lib/utils";
import { Command, CommandGroup, CommandItem, CommandList } from "../ui/command";
import { EnvironmentMachineIcon } from "../EnvironmentMachineIcon";
import { PierreEntryIcon } from "./PierreEntryIcon";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import "./ComposerCommandMenu.css";
import {
  type ComposerMenuHighlight,
  resolveComposerMenuActiveItemId,
  useComposerMenuActiveItemId,
} from "./composerMenuHighlight";
import { resolvePullRequestState } from "../pullRequest/pullRequestPresentation";

export type ComposerCommandItem =
  | {
      id: string;
      type: "path";
      path: string;
      pathKind: ProjectEntry["kind"];
      searchTarget: ComposerPathSearchTarget;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "slash-command";
      command: ComposerSlashCommand;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "provider-slash-command";
      provider: ProviderDriverKind;
      command: ServerProviderSlashCommand;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "skill";
      provider: ProviderDriverKind;
      skill: ServerProviderSkill;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "pull-request";
      pullRequest: PullRequestContextMetadata;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "thread";
      thread: ScopedThreadRef;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "environment";
      environmentId: EnvironmentId;
      machine: EnvironmentMachineKind;
      label: string;
      description: string;
    }
  | {
      id: string;
      type: "model";
      instanceId: ProviderInstanceId;
      model: string;
      driverKind: ProviderDriverKind;
      providerDisplayName: string;
      acpRegistryAgentId: string | undefined;
      acpRegistryIconUrl: string | undefined;
      label: string;
      description: string;
      modelSearchText: string;
    };

// Mounting every row only gets slow well past this; below it, plain rows cost less than a list.
const MAX_PLAIN_ROWS = 50;

export const ComposerCommandMenu = memo(function ComposerCommandMenu(props: {
  listId: string;
  composerFormRef: RefObject<HTMLFormElement | null>;
  items: ComposerCommandItem[];
  resolvedTheme: "light" | "dark";
  isLoading: boolean;
  triggerKind: ComposerTriggerKind | null;
  emptyStateText?: string;
  highlight: ComposerMenuHighlight;
  searchKey: string | null;
  onSelect: (item: ComposerCommandItem) => void;
  onDismiss: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const { highlight, searchKey } = props;
  const activeItemId = useComposerMenuActiveItemId(highlight, props.items, searchKey);
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollElement, setScrollElement] = useState<HTMLElement | null>(null);
  const pointerHighlightedItemIdRef = useRef<string | null>(null);
  const keyboardHighlightRef = useRef(false);

  const setHighlightedItem = (itemId: string | null) =>
    highlight.setState({ highlightedItemId: itemId, highlightedSearchKey: searchKey });
  const onPointerHighlight = (itemId: string) => {
    pointerHighlightedItemIdRef.current = itemId;
    setHighlightedItem(itemId);
  };
  // A keyboard highlight that opens to two lines must stay in view; a hovered row never scrolls.
  const onActiveRowExpand = (row: HTMLElement) => {
    if (keyboardHighlightRef.current) row.scrollIntoView({ block: "nearest" });
  };
  const onRowHighlighted = (itemId: string, row: HTMLElement) => {
    keyboardHighlightRef.current = pointerHighlightedItemIdRef.current !== itemId;
    pointerHighlightedItemIdRef.current = null;
    if (keyboardHighlightRef.current) row.scrollIntoView({ block: "nearest" });
  };

  const onOutsidePointerDown = useEffectEvent((event: PointerEvent) => {
    const path = event.composedPath();
    const list = listRef.current;
    const composerForm = props.composerFormRef.current;
    if ((list && path.includes(list)) || (composerForm && path.includes(composerForm))) return;
    props.onDismiss();
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- dismisses the drawer on outside pointer down
  useEffect(() => {
    const doc = listRef.current?.ownerDocument;
    if (!doc) return;
    const onPointerDown = (event: PointerEvent) => onOutsidePointerDown(event);
    doc.addEventListener("pointerdown", onPointerDown, true);
    return () => doc.removeEventListener("pointerdown", onPointerDown, true);
  }, []);

  const virtualized = props.items.length > MAX_PLAIN_ROWS;
  // aria-activedescendant names the highlighted row even when it is scrolled away.
  const pinnedIndices = () => {
    const index = props.items.findIndex((item) => item.id === activeItemId);
    return index < 0 ? [] : [index];
  };
  // Rows subscribe to the highlight themselves: a list row re-renders whenever this changes.
  const renderRow = ({ item, index }: { item: ComposerCommandItem; index: number }) => (
    <HighlightableMenuItem
      key={item.id}
      highlight={highlight}
      items={props.items}
      searchKey={searchKey}
      index={index}
      itemCount={props.items.length}
      optionId={composerSuggestionOptionId(props.listId, item.id)}
      item={item}
      triggerKind={props.triggerKind}
      resolvedTheme={props.resolvedTheme}
      onHighlighted={onRowHighlighted}
      onActiveRowExpand={onActiveRowExpand}
      onPointerHighlight={onPointerHighlight}
      onSelect={props.onSelect}
    />
  );

  return (
    <Command
      autoHighlight={false}
      mode="none"
      onItemHighlighted={(highlightedValue, { reason }) => {
        const itemId = typeof highlightedValue === "string" ? highlightedValue : null;
        if (reason === "pointer" && itemId !== null && itemId !== activeItemId) {
          onPointerHighlight(itemId);
          return;
        }
        pointerHighlightedItemIdRef.current = null;
        setHighlightedItem(itemId);
      }}
    >
      {/* The rows are the top of the composer card; ComposerCommandMenu.css draws the shared surface. */}
      <div
        ref={listRef}
        className="flex min-h-0 w-full flex-col overflow-hidden"
        data-composer-command-drawer="true"
        data-composer-picker=""
      >
        {props.items.length > 0 ? (
          <CommandList
            id={props.listId}
            aria-label={
              props.triggerKind ? m(LISTBOX_LABEL_BY_TRIGGER[props.triggerKind]) : undefined
            }
            className="min-h-0"
            scrollAreaClassName="max-h-72"
          >
            <CommandGroup
              ref={
                virtualized
                  ? (node) =>
                      setScrollElement(
                        node?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null,
                      )
                  : undefined
              }
            >
              {virtualized ? (
                <LegendList<ComposerCommandItem>
                  scrollElement={scrollElement}
                  data={props.items}
                  keyExtractor={(item) => item.id}
                  renderItem={renderRow}
                  extraData={renderRow}
                  estimatedItemSize={32}
                  alwaysRender={{ indices: pinnedIndices() }}
                />
              ) : (
                props.items.map((item, index) => renderRow({ item, index }))
              )}
            </CommandGroup>
          </CommandList>
        ) : (
          <p data-composer-picker-empty="">
            {props.isLoading
              ? props.triggerKind === "skill" || props.triggerKind === "slash-command"
                ? gt`Searching workspace skills...`
                : props.triggerKind === "pull-request"
                  ? gt`Finding pull request...`
                  : gt`Searching workspace files...`
              : (props.emptyStateText ??
                (props.triggerKind === "skill"
                  ? gt`No skills found. Try / to browse provider commands.`
                  : props.triggerKind === "path"
                    ? gt`No matching files or folders.`
                    : gt`No matching command.`))}
          </p>
        )}
        <span aria-hidden="true" data-composer-picker-seam="" />
      </div>
    </Command>
  );
});

function HighlightableMenuItem({
  highlight,
  items,
  searchKey,
  ...row
}: Omit<ComponentProps<typeof ComposerCommandMenuItem>, "isActive"> & {
  highlight: ComposerMenuHighlight;
  items: ReadonlyArray<ComposerCommandItem>;
  searchKey: string | null;
}) {
  const isActive = useStore(
    highlight,
    (state) =>
      // Only the picked row or the first can be active, so the others skip searching the list.
      (row.index === 0 || state.highlightedItemId === row.item.id) &&
      resolveComposerMenuActiveItemId({ items, currentSearchKey: searchKey, ...state }) ===
        row.item.id,
  );
  return <ComposerCommandMenuItem {...row} isActive={isActive} />;
}

const ComposerCommandMenuItem = memo(function ComposerCommandMenuItem(props: {
  index: number;
  itemCount: number;
  optionId: string;
  item: ComposerCommandItem;
  triggerKind: ComposerTriggerKind | null;
  resolvedTheme: "light" | "dark";
  isActive: boolean;
  onHighlighted: (itemId: string, row: HTMLElement) => void;
  onActiveRowExpand: (row: HTMLElement) => void;
  onPointerHighlight: (itemId: string) => void;
  onSelect: (item: ComposerCommandItem) => void;
}) {
  const m = useMessages();
  const skillSourceKind =
    props.item.type === "skill" ? resolveProviderSkillSourceKind(props.item.skill) : null;
  const isSlashSkill =
    props.triggerKind === "slash-command" && props.item.type === "skill" ? props.item.skill : null;
  const pullRequestPresentation =
    props.item.type === "pull-request" ? resolvePullRequestState(props.item.pullRequest, m) : null;
  const rowRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  if (expanded && !props.isActive) setExpanded(false);
  const onHighlighted = useEffectEvent(props.onHighlighted);
  const onActiveRowExpand = useEffectEvent(props.onActiveRowExpand);
  // The list can mount and highlight a far row in one commit, and only then measure and place it.
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- scrolls the highlighted row's DOM node into view
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (props.isActive && row) queueMicrotask(() => onHighlighted(props.item.id, row));
  }, [props.isActive, props.item.id]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures the one-line description so only a cut-off one opens the row to two lines
  useLayoutEffect(() => {
    const description = descriptionRef.current;
    if (!props.isActive || !description) return;
    const measure = () => {
      if (description.scrollWidth > description.clientWidth) setExpanded(true);
    };
    measure();
    return observeResize(description, measure);
  }, [props.isActive]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps a row that just grew to two lines inside the scroll viewport
  useLayoutEffect(() => {
    if (expanded && rowRef.current) onActiveRowExpand(rowRef.current);
  }, [expanded]);

  const descriptionDirection = props.item.type === "path" ? "ltr" : "auto";
  const label = (
    <span data-composer-picker-label="">
      {isSlashSkill ? (
        <>
          <span data-composer-picker-prefix="">/skill:</span>
          {formatProviderSkillDisplayName(isSlashSkill)}
        </>
      ) : (
        props.item.label
      )}
    </span>
  );
  const source =
    props.isActive && skillSourceKind ? (
      <span data-composer-picker-source="">{m(SKILL_SOURCE_LABEL_BY_KIND[skillSourceKind])}</span>
    ) : null;

  return (
    <CommandItem
      ref={rowRef}
      render={<div id={props.optionId} />}
      index={props.index}
      // A long list mounts only the rows near the viewport, so the browser cannot count the set itself.
      aria-posinset={props.index + 1}
      aria-setsize={props.itemCount}
      aria-selected={props.isActive}
      value={props.item.id}
      data-composer-item-id={props.item.id}
      data-composer-picker-expanded={(props.isActive && expanded) || undefined}
      active={props.isActive}
      onMouseMove={() => {
        if (!props.isActive) props.onPointerHighlight(props.item.id);
      }}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={() => {
        props.onSelect(props.item);
      }}
    >
      {props.item.type === "path" ? (
        <PierreEntryIcon
          pathValue={props.item.path}
          kind={props.item.pathKind}
          theme={props.resolvedTheme}
        />
      ) : null}
      {props.item.type === "thread" ? (
        <MessagesSquareIcon aria-hidden="true" className="size-4 shrink-0 text-secondary-label" />
      ) : null}
      {props.item.type === "environment" ? (
        <EnvironmentMachineIcon
          kind={props.item.machine}
          aria-hidden="true"
          className="size-4 shrink-0 text-secondary-label"
        />
      ) : null}
      {props.item.type === "model" ? (
        <ProviderInstanceIcon
          driverKind={props.item.driverKind}
          displayName={props.item.providerDisplayName}
          acpRegistryAgentId={props.item.acpRegistryAgentId}
          acpRegistryIconUrl={props.item.acpRegistryIconUrl}
          className="size-4 shrink-0"
          iconClassName="size-4"
        />
      ) : null}
      {pullRequestPresentation ? (
        <pullRequestPresentation.Icon
          role="img"
          aria-label={pullRequestPresentation.label}
          className={cn("size-4 shrink-0", pullRequestPresentation.toneClassName)}
        />
      ) : null}
      {props.isActive && expanded ? (
        <span data-composer-picker-stack="">
          {label}
          <span data-composer-picker-description="full" dir={descriptionDirection}>
            {props.item.description}
          </span>
        </span>
      ) : (
        <>
          {label}
          <span ref={descriptionRef} data-composer-picker-description="" dir={descriptionDirection}>
            {props.item.description}
          </span>
        </>
      )}
      {source}
    </CommandItem>
  );
});

export function composerSuggestionOptionId(listId: string, itemId: string): string {
  // JSON escapes lone UTF-16 surrogates before URI encoding without losing identity.
  return `${listId}-${encodeURIComponent(JSON.stringify(itemId))}`;
}

const LISTBOX_LABEL_BY_TRIGGER: Record<ComposerTriggerKind, string> = {
  path: msg("Files and folders"),
  "pull-request": msg("Pull requests"),
  "slash-command": msg("Commands"),
  skill: msg("Skills"),
};

const SKILL_SOURCE_LABEL_BY_KIND: Record<ProviderSkillSourceKind, string | Msg> = {
  app: msg({ context: "skill source badge" })`App`,
  repo: msg({ context: "skill source badge" })`Repo`,
  project: msg({ context: "skill source badge" })`Project`,
  personal: msg({ context: "skill source badge" })`Personal`,
  system: msg({ context: "skill source badge" })`System`,
  other: msg({ context: "skill source badge" })`Provider`,
};
