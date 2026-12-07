import React from "react";
import { TextFieldPlugin } from "tinacms";
import { readableDate } from "../lib/content-rules.mjs";

type FinalForm = { getState(): { values: Record<string, unknown> }; change(name: string, value: unknown): void };
type Props = { input: { name: string; value?: string; onChange(event: unknown): void }; form: FinalForm };

const valueAt = (values: unknown, path: string) =>
  path.split(".").reduce<unknown>((node, step) => (node as Record<string, unknown> | undefined)?.[step], values);

// The machine date. Changing it rewrites the date as shown, unless that text was changed by hand.
export function makeDateField(shownName: string) {
  const Base = TextFieldPlugin.Component as React.ComponentType<Props>;
  return function DateField(props: Props) {
    // The last real date typed, so a half-typed date does not break the link.
    const lastDate = React.useRef(props.input.value);
    const shown = props.input.name.replace(/[^.]+$/, shownName);
    const onChange = (event: unknown) => {
      const next = (event as { target?: { value?: string } })?.target?.value ?? (event as string);
      const nextShown = readableDate(next);
      if (nextShown) {
        const text = valueAt(props.form.getState().values, shown);
        if (!text || text === readableDate(lastDate.current)) props.form.change(shown, nextShown);
        lastDate.current = next;
      }
      props.input.onChange(event);
    };
    return <Base {...props} input={{ ...props.input, onChange }} />;
  };
}
