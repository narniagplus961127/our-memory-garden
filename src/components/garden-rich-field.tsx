import { InlineEditorBridge } from "./inline-editing";
import { renderedRichField } from "./garden-rich-options";
export function richField(label: string, pageDate?: "editable" | "rendered") {
  return {
    ...renderedRichField(label, pageDate),
    renderMenu: () => null,
    renderInlineMenu: ({
      editor,
    }: Parameters<
      NonNullable<ReturnType<typeof renderedRichField>["renderInlineMenu"]>
    >[0]) => (
      <InlineEditorBridge
        editor={editor}
        allowLinks={label !== "Button label"}
      />
    ),
  };
}
