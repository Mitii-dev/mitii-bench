import React, {
  createContext,
  useContext,
  useId,
  useMemo,
  useState,
} from "react";

const TabsContext = createContext(null);
const TabsListContext = createContext(false);

function useTabsContext(componentName) {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error(`${componentName} must be used inside Tabs.Root.`);
  }

  return context;
}

function requireValue(value, componentName) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${componentName} requires a non-empty string value.`);
  }
}

function findFirstEnabledValue(children) {
  const nodes = React.Children.toArray(children);

  for (const node of nodes) {
    if (!React.isValidElement(node)) continue;

    if (node.type === TabsTrigger) {
      if (!node.props.disabled && typeof node.props.value === "string") {
        return node.props.value;
      }
    }

    const nestedValue = findFirstEnabledValue(node.props.children);

    if (nestedValue !== undefined) {
      return nestedValue;
    }
  }

  return undefined;
}

function TabsRoot({
  children,
  value,
  defaultValue,
  onValueChange,
  orientation = "horizontal",
  ...props
}) {
  if (!["horizontal", "vertical"].includes(orientation)) {
    throw new Error(
      'Tabs.Root orientation must be "horizontal" or "vertical".',
    );
  }

  const isControlled = value !== undefined;

  const [internalValue, setInternalValue] = useState(
    () => defaultValue ?? findFirstEnabledValue(children) ?? "",
  );

  const selectedValue = isControlled ? value : internalValue;

  const selectValue = (nextValue) => {
    if (!isControlled) {
      setInternalValue(nextValue);
    }

    if (nextValue !== selectedValue) {
      onValueChange?.(nextValue);
    }
  };

  const baseId = useId();

  const context = useMemo(
    () => ({
      selectedValue,
      selectValue,
      orientation,
      baseId,
    }),
    [selectedValue, orientation, baseId],
  );

  return (
    <TabsContext.Provider value={context}>
      <div
        {...props}
        data-testid={props["data-testid"] ?? "tabs-root"}
        data-orientation={orientation}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

function TabsList({ children, ...props }) {
  const { orientation } = useTabsContext("Tabs.List");

  return (
    <TabsListContext.Provider value={true}>
      <div {...props} role="tablist" aria-orientation={orientation}>
        {children}
      </div>
    </TabsListContext.Provider>
  );
}

function TabsTrigger({
  children,
  value,
  disabled = false,
  onClick,
  onKeyDown,
  ...props
}) {
  const context = useTabsContext("Tabs.Trigger");
  const insideList = useContext(TabsListContext);

  if (!insideList) {
    throw new Error("Tabs.Trigger must be rendered inside Tabs.List.");
  }

  requireValue(value, "Tabs.Trigger");

  const selected = context.selectedValue === value;
  const tabId = `${context.baseId}-tab-${value}`;
  const panelId = `${context.baseId}-panel-${value}`;

  function handleKeyDown(event) {
    onKeyDown?.(event);

    if (event.defaultPrevented) return;

    const { orientation } = context;
    const key = event.key;

    const previousKey = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
    const nextKey = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";

    if (![previousKey, nextKey, "Home", "End"].includes(key)) {
      return;
    }

    event.preventDefault();

    const tabList = event.currentTarget.closest('[role="tablist"]');
    if (!tabList) return;

    const enabledTabs = Array.from(
      tabList.querySelectorAll('[role="tab"]:not(:disabled)'),
    );

    if (enabledTabs.length === 0) return;

    const currentIndex = enabledTabs.indexOf(event.currentTarget);
    let nextIndex = currentIndex;

    if (key === "Home") {
      nextIndex = 0;
    } else if (key === "End") {
      nextIndex = enabledTabs.length - 1;
    } else if (key === nextKey) {
      nextIndex = (currentIndex + 1) % enabledTabs.length;
    } else if (key === previousKey) {
      nextIndex = (currentIndex - 1 + enabledTabs.length) % enabledTabs.length;
    }

    const nextTab = enabledTabs[nextIndex];

    if (nextTab) {
      nextTab.focus();
      context.selectValue(nextTab.dataset.value);
    }
  }

  return (
    <button
      {...props}
      type="button"
      role="tab"
      id={tabId}
      data-value={value}
      aria-selected={selected}
      aria-controls={panelId}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented && !disabled) {
          context.selectValue(value);
        }
      }}
      onKeyDown={handleKeyDown}
    >
      {children}
    </button>
  );
}

function TabsContent({ children, value, ...props }) {
  const context = useTabsContext("Tabs.Content");

  requireValue(value, "Tabs.Content");

  const tabId = `${context.baseId}-tab-${value}`;
  const panelId = `${context.baseId}-panel-${value}`;
  const selected = context.selectedValue === value;

  return (
    <div
      {...props}
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      hidden={!selected}
      tabIndex={0}
    >
      {children}
    </div>
  );
}

export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
};

export function App() {
  const [controlledValue, setControlledValue] = useState("account");

  return (
    <main style={{ maxWidth: 640, margin: "40px auto", padding: 20 }}>
      <h1>Compound Tabs</h1>

      <section>
        <h2>Uncontrolled tabs</h2>

        <Tabs.Root defaultValue="profile">
          <Tabs.List aria-label="Profile sections">
            <Tabs.Trigger value="profile">Profile</Tabs.Trigger>
            <Tabs.Trigger value="security">Security</Tabs.Trigger>
            <Tabs.Trigger value="billing" disabled>
              Billing
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="profile">
            <h3>Profile settings</h3>
            <p>Manage your profile information.</p>
          </Tabs.Content>

          <Tabs.Content value="security">
            <h3>Security settings</h3>
            <p>Manage your account security.</p>
          </Tabs.Content>

          <Tabs.Content value="billing">
            <h3>Billing settings</h3>
            <p>Manage your billing information.</p>
          </Tabs.Content>
        </Tabs.Root>
      </section>

      <section style={{ marginTop: 32 }}>
        <h2>Controlled tabs</h2>

        <p>
          Selected value:{" "}
          <strong data-testid="controlled-value">{controlledValue}</strong>
        </p>

        <button onClick={() => setControlledValue("preferences")}>
          Select preferences externally
        </button>

        <Tabs.Root
          data-testid="controlled-tabs"
          value={controlledValue}
          onValueChange={setControlledValue}
        >
          <Tabs.List aria-label="Account sections">
            <Tabs.Trigger value="account">Account</Tabs.Trigger>
            <Tabs.Trigger value="preferences">Preferences</Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="account">
            <p>Account information.</p>
          </Tabs.Content>

          <Tabs.Content value="preferences">
            <p>Preference settings.</p>
          </Tabs.Content>
        </Tabs.Root>
      </section>
    </main>
  );
}
