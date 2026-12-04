import type { NavSettings } from "./settings";

type BooleanSetting = {
  [K in keyof NavSettings]: NavSettings[K] extends boolean ? K : never;
}[keyof NavSettings];

interface CheckboxOptionProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function CheckboxOption({ label, checked, onChange }: CheckboxOptionProps) {
  return (
    <label className="opt">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />{" "}
      {label}
    </label>
  );
}

interface RadioGroupProps<Value extends string> {
  legend: string;
  /** Shared by the radios so the browser treats them as one group. */
  name: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
}

function RadioGroup<Value extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: RadioGroupProps<Value>) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {options.map((option) => (
        <label className="opt" key={option.value}>
          <input
            type="radio"
            name={name}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />{" "}
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

const CHECKBOX_OPTIONS: { setting: BooleanSetting; label: string }[] = [
  { setting: "tabEntersMessage", label: "Tab on a message enters its content" },
  { setting: "f6", label: "F6 cycles regions" },
  { setting: "showHint", label: "Show contextual key hint" },
  { setting: "announce", label: "Announce via live region" },
];

interface Props {
  settings: NavSettings;
  onChange: <K extends keyof NavSettings>(key: K, value: NavSettings[K]) => void;
  /** Most recent announcements, newest first. */
  log: string[];
}

/** Side panel for changing the keyboard model live and reading what was announced. */
export function LabPanel({ settings, onChange, log }: Props) {
  return (
    <aside className="lab" aria-label="Prototype controls">
      <h2>Navigation lab</h2>
      <p className="muted">
        Prototype for{" "}
        <a href="https://github.com/carbon-design-system/carbon-ai-chat/issues/1209">
          carbon-ai-chat #1209
        </a>
        . Change the model, then try it with the keyboard.
      </p>

      <RadioGroup
        legend="Entry key (from message box)"
        name="entry"
        value={settings.entryKey}
        options={[
          { value: "ArrowUp", label: "↑ at start of input" },
          { value: "Alt+ArrowUp", label: "Alt + ↑ anywhere" },
        ]}
        onChange={(value) => onChange("entryKey", value)}
      />

      <RadioGroup
        legend="Message focused on entry"
        name="target"
        value={settings.entryTarget}
        options={[
          { value: "last", label: "Latest message" },
          { value: "remembered", label: "Last visited message" },
        ]}
        onChange={(value) => onChange("entryTarget", value)}
      />

      <fieldset>
        <legend>Options</legend>
        {CHECKBOX_OPTIONS.map(({ setting, label }) => (
          <CheckboxOption
            key={setting}
            label={label}
            checked={settings[setting]}
            onChange={(checked) => onChange(setting, checked)}
          />
        ))}
      </fieldset>

      <h3>Announcements</h3>
      {log.length ? (
        <ol className="log">
          {log.map((entry, i) => (
            <li key={`${i}-${entry}`}>{entry}</li>
          ))}
        </ol>
      ) : (
        <p className="muted">Nothing announced yet.</p>
      )}
    </aside>
  );
}
