import { Button } from "@/components/ui/button";
import { GallerySettings } from "./gallery-settings";
import {
  GridCanvas,
  PhotoSwiperCanvas,
  PhotoGridSettings,
} from "./photo-grid-settings";
import { photoSwiperDefaults } from "@/lib/photo-swiper";
import { Input } from "./ui/input";
import { PhotoPicker } from "./media-library";
import { PageGrid, PageGridSettings } from "./page-grid";
import { DestinationPicker } from "./destination-picker";
import { ButtonDestination } from "./button-destination";
import { ButtonRadiusControl } from "./button-radius";
import { AnimationSettings } from "./animation-settings";
import { BackgroundColour } from "./background-colour";
import { BlockSpacingControl } from "./block-spacing";
import { richField } from "./garden-rich-field";
import { CanvasPhotoAction } from "./canvas-photo-action";
import { PhotoControls } from "./editor-photo-controls";
import { PhotoDescriptionInput } from "./photo-description-input";
import { ImageFraming } from "./image-framing";
import { CanvasRichText } from "./canvas-rich-text";
import { Label } from "./ui/label";
import { BlockNumberInput } from "./block-number-input";
import { dividerEmoji, dividerIcons } from "@/lib/divider";
import { NativeSelect, NativeSelectOption } from "./ui/native-select";
import { CustomEmbedCodeField } from "./custom-embed";
import { validCountUpDate, validCountUpTime } from "@/lib/live-count-up";
import { customEmbedMaxHeight, customEmbedMinHeight } from "@/lib/custom-embed";
import { cloneElement, isValidElement } from "react";
import {
  SectionContentBackground,
  SectionColumnAlignment,
  SectionWidth,
} from "./section-settings";
import { createGardenRenderers } from "./garden-renderers";
import type { Config, PuckContext } from "@puckeditor/core";
import type { ReactNode } from "react";
import type { BlockSpacing } from "./block-spacing";
import type { GardenBlocks } from "./garden-block-types";
export type { GardenBlocks } from "./garden-block-types";

function RichContent({
  id,
  puck,
  type,
  children,
}: {
  id: string;
  puck: PuckContext;
  type: string;
  children: ReactNode;
}) {
  return puck.isEditing ? (
    <CanvasRichText id={id} type={type}>
      {children}
    </CanvasRichText>
  ) : (
    children
  );
}

const blockRenderers = createGardenRenderers({
  RichContent,
  GridCanvas,
  PhotoSwiperCanvas,
  PageGridCanvas: PageGrid,
  ImageControls: ({ id, hasPhoto }) => (
    <PhotoControls>
      <CanvasPhotoAction id={id} hasPhoto={hasPhoto} />
    </PhotoControls>
  ),
});
const appearance = {
  animation: {
    type: "custom" as const,
    label: "Animation",
    render: ({
      value,
      onChange,
    }: {
      value?: "none" | "fade-in";
      onChange: (value: "none" | "fade-in") => void;
    }) => <AnimationSettings value={value} onChange={onChange} />,
  },
  backgroundColor: {
    type: "custom" as const,
    label: "Background colour",
    render: ({
      value,
      onChange,
    }: {
      value?: string;
      onChange: (value: string) => void;
    }) => <BackgroundColour value={value} onChange={onChange} />,
  },
  padding: {
    type: "number" as const,
    label: "All sides padding · px",
    min: 0,
    max: 120,
    step: 1,
    visible: false,
  },
  paddingSides: {
    type: "custom" as const,
    label: "Padding",
    render: ({
      value,
      onChange,
    }: {
      value?: BlockSpacing;
      onChange: (value: BlockSpacing) => void;
    }) => (
      <BlockSpacingControl label="Padding" value={value} onChange={onChange} />
    ),
  },
  marginSides: {
    type: "custom" as const,
    label: "Margin",
    render: ({
      value,
      onChange,
    }: {
      value?: BlockSpacing;
      onChange: (value: BlockSpacing) => void;
    }) => (
      <BlockSpacingControl label="Margin" value={value} onChange={onChange} />
    ),
  },
  radius: {
    type: "number" as const,
    label: "Corner radius · px",
    min: 0,
    max: 24,
    step: 1,
  },
};
const alignment = {
  type: "select" as const,
  label: "Alignment",
  options: [
    { label: "Left", value: "left" },
    { label: "Centre", value: "center" },
    { label: "Right", value: "right" },
  ],
};
const backgrounds = {
  type: "select" as const,
  label: "Background",
  options: [
    { label: "Transparent", value: "transparent" },
    { label: "Paper", value: "paper" },
    { label: "Sage", value: "sage" },
    { label: "Clay", value: "clay" },
  ],
};
const spacing = {
  type: "select" as const,
  label: "Spacing",
  options: [
    { label: "Compact", value: "compact" },
    { label: "Comfortable", value: "comfortable" },
    { label: "Spacious", value: "spacious" },
  ],
};
const shown = [
  { label: "Show", value: true },
  { label: "Hide", value: false },
];
export const gardenConfig: Config<
  GardenBlocks,
  {
    showTitle?: boolean;
  }
> = {
  root: {
    fields: {
      showTitle: {
        type: "radio",
        visible: false,
        label: "Show page title",
        options: [
          { label: "Show", value: true },
          { label: "Hide", value: false },
        ],
      },
    },
    render: ({ children, puck }) => (
      <div
        className={
          puck.isEditing
            ? "garden-document garden-document-editing"
            : "garden-document"
        }
      >
        {/* Puck supplies its root drop area as children. Restrict that existing area;
                    nested content uses Slot allow lists, without adding deprecated DropZones. */}
        {puck.isEditing &&
        isValidElement<{
          allow?: string[];
        }>(children)
          ? cloneElement(children, { allow: ["Section"] })
          : children}
      </div>
    ),
  },
  components: {
    Divider: {
      label: "Divider",
      fields: {
        ...appearance,
        dividerIcon: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Icon</Label>
              <NativeSelect
                id={id}
                value={value ?? "logo"}
                onChange={(event) => {
                  const next = dividerIcons.find(
                    (icon) => icon === event.currentTarget.value,
                  );
                  if (next) onChange(next);
                }}
              >
                <NativeSelectOption value="logo">
                  Garden logo
                </NativeSelectOption>
                <NativeSelectOption value="star">Star</NativeSelectOption>
                <NativeSelectOption value="heart">Heart</NativeSelectOption>
                <NativeSelectOption value="custom">
                  Custom emoji
                </NativeSelectOption>
              </NativeSelect>
            </div>
          ),
        },
        dividerEmoji: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Custom emoji</Label>
              <Input
                id={id}
                value={value ?? ""}
                placeholder="🌿"
                maxLength={64}
                onChange={(event) =>
                  onChange(dividerEmoji(event.currentTarget.value))
                }
              />
            </div>
          ),
        },
      },
      resolveFields: ({ props }, { fields }) => {
        if (props.dividerIcon === "custom") return fields;
        const { dividerEmoji: _emoji, ...visibleFields } = fields;
        return visibleFields;
      },
      defaultProps: { dividerIcon: "logo", dividerEmoji: "" },
      render: blockRenderers.Divider,
    },
    LiveCountUp: {
      label: "Live Count Up",
      fields: {
        ...appearance,
        heading: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Heading</Label>
              <Input
                id={id}
                value={value ?? ""}
                maxLength={200}
                onChange={(event) => onChange(event.currentTarget.value)}
              />
            </div>
          ),
        },
        startDate: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Start date</Label>
              <Input
                id={id}
                type="date"
                value={value ?? ""}
                min="1000-01-01"
                max="9999-12-31"
                onChange={(event) => {
                  const next = event.currentTarget.value;
                  if (!next || validCountUpDate(next)) onChange(next);
                }}
              />
            </div>
          ),
        },
        startTime: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Start time (Malaysia time)</Label>
              <Input
                id={id}
                type="time"
                value={value ?? ""}
                aria-describedby={id + "-help"}
                onChange={(event) => {
                  const next = event.currentTarget.value;
                  if (!next || validCountUpTime(next)) onChange(next);
                }}
              />
              <small id={id + "-help"} className="muted">
                Leave blank to start at midnight.
              </small>
            </div>
          ),
        },
        countFormat: {
          type: "select",
          label: "Display format",
          options: [
            { label: "Years, months and days", value: "calendar" },
            { label: "Total days", value: "total-days" },
          ],
        },
        countLanguage: {
          type: "select",
          label: "Unit labels",
          options: [
            { label: "Chinese", value: "zh" },
            { label: "English", value: "en" },
          ],
        },
        showClock: {
          type: "radio",
          label: "Hours, minutes and seconds",
          options: shown,
        },
        showStartCaption: {
          type: "radio",
          label: "Start date caption",
          options: shown,
        },
        startCaption: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Caption text</Label>
              <Input
                id={id}
                value={value ?? ""}
                maxLength={200}
                placeholder="Use the start date"
                onChange={(event) => onChange(event.currentTarget.value)}
              />
            </div>
          ),
        },
        digitMotion: {
          type: "select",
          label: "Digit animation",
          options: [
            { label: "Roll upward", value: "roll" },
            { label: "Off", value: "none" },
          ],
        },
        digitSize: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <BlockNumberInput
              id={id}
              label="Number size · px"
              placeholder="Auto"
              min={14}
              max={80}
              value={value}
              onChange={onChange}
            />
          ),
        },
        digitColor: {
          type: "custom",
          render: ({ value, onChange }) => (
            <BackgroundColour
              label="Counter colour"
              defaultLabel="Site default"
              value={value}
              onChange={onChange}
            />
          ),
        },
        align: alignment,
      },
      defaultProps: {
        heading: "",
        startDate: "",
        startTime: "",
        countFormat: "calendar",
        countLanguage: "zh",
        showClock: true,
        showStartCaption: false,
        startCaption: "",
        digitMotion: "roll",
        align: "center",
      },
      render: blockRenderers.LiveCountUp,
    },
    CustomEmbed: {
      label: "Custom Embed",
      fields: {
        ...appearance,
        embedTitle: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <div className="grid gap-2">
              <Label htmlFor={id}>Embed title</Label>
              <Input
                id={id}
                value={value ?? ""}
                maxLength={150}
                placeholder="Describe the embed"
                onChange={(event) => onChange(event.currentTarget.value)}
              />
            </div>
          ),
        },
        embedCode: {
          type: "custom",
          render: ({ value, onChange }) => (
            <CustomEmbedCodeField value={value} onChange={onChange} />
          ),
        },
        embedHeight: {
          type: "custom",
          render: ({ id, value, onChange }) => (
            <BlockNumberInput
              id={id}
              label="Height · px"
              placeholder="320"
              min={customEmbedMinHeight}
              max={customEmbedMaxHeight}
              value={value}
              onChange={onChange}
            />
          ),
        },
      },
      defaultProps: { embedTitle: "", embedCode: "", embedHeight: 320 },
      render: blockRenderers.CustomEmbed,
    },
    PhotoGrid: {
      label: "Photo grid",
      fields: {
        ...appearance,
        gridId: {
          type: "custom",
          render: () => <PhotoGridSettings />,
        },
        maxColumns: {
          type: "select",
          label: "Maximum columns",
          options: [1, 2, 3, 4].map((value) => ({
            label: String(value),
            value,
          })),
        },
        photoGap: {
          type: "custom",
          label: "Photo gap",
          render: ({ value, onChange }) => (
            <label className="grid gap-2">
              Gap (px)
              <Input
                type="number"
                min={0}
                max={40}
                value={value ?? 12}
                onChange={(event) => {
                  const next = event.target.valueAsNumber;
                  if (Number.isInteger(next) && next >= 0 && next <= 40)
                    onChange(next);
                }}
              />
            </label>
          ),
        },
        photoRadius: {
          type: "custom",
          label: "Photo corner radius",
          render: ({ value, onChange }) => (
            <label className="grid gap-2">
              Corner radius (px)
              <Input
                type="number"
                min={0}
                max={40}
                value={value ?? 2}
                onChange={(event) => {
                  const next = event.target.valueAsNumber;
                  if (Number.isInteger(next) && next >= 0 && next <= 40)
                    onChange(next);
                }}
              />
            </label>
          ),
        },
        photoAnimation: {
          type: "custom",
          render: ({ value, onChange }) => (
            <AnimationSettings
              label="Photo animation"
              value={value}
              onChange={onChange}
            />
          ),
        },
      },
      defaultProps: {
        maxColumns: 4,
        photoGap: 12,
        photoRadius: 2,
        photoAnimation: "fade-in",
      },
      render: blockRenderers.PhotoGrid,
    },
    PhotoSwiper: {
      label: "Photo swiper",
      fields: {
        ...appearance,
        gridId: {
          type: "custom",
          render: () => <PhotoGridSettings />,
        },
        swiperDesktop: {
          type: "select",
          label: "Photos per view · desktop",
          options: [1, 2, 3, 4].map((value) => ({
            label: String(value),
            value,
          })),
        },
        swiperMobile: {
          type: "select",
          label: "Photos per view · mobile",
          options: [1, 2].map((value) => ({ label: String(value), value })),
        },
        swiperShape: {
          type: "select",
          label: "Image shape",
          options: [
            { label: "Original proportions (fit)", value: "original" },
            { label: "Photo (3:2)", value: "photo" },
            { label: "Square", value: "square" },
            { label: "Landscape", value: "landscape" },
            { label: "Portrait", value: "portrait" },
          ],
        },
        swiperArrows: {
          type: "radio",
          label: "Previous/next arrows",
          options: shown,
        },
        swiperDots: { type: "radio", label: "Pagination dots", options: shown },
        swiperZoom: {
          type: "radio",
          label: "Click to zoom",
          options: [
            { label: "Enabled", value: true },
            { label: "Disabled", value: false },
          ],
        },
        swiperAutoplay: {
          type: "radio",
          label: "Autoplay",
          options: [
            { label: "Disabled", value: false },
            { label: "Enabled", value: true },
          ],
        },
        swiperInterval: {
          type: "number",
          label: "Seconds between photos",
          min: 2,
          max: 60,
        },
        swiperLoop: {
          type: "radio",
          label: "Loop photos",
          options: [
            { label: "Disabled", value: false },
            { label: "Enabled", value: true },
          ],
        },
        photoGap: {
          type: "custom",
          label: "Photo gap",
          render: ({ value, onChange }) => (
            <label className="grid gap-2">
              Gap (px)
              <Input
                type="number"
                min={0}
                max={40}
                value={value ?? 12}
                onChange={(event) => {
                  const next = event.target.valueAsNumber;
                  if (Number.isInteger(next) && next >= 0 && next <= 40)
                    onChange(next);
                }}
              />
            </label>
          ),
        },
        photoRadius: {
          type: "custom",
          label: "Photo corner radius",
          render: ({ value, onChange }) => (
            <label className="grid gap-2">
              Corner radius (px)
              <Input
                type="number"
                min={0}
                max={40}
                value={value ?? 2}
                onChange={(event) => {
                  const next = event.target.valueAsNumber;
                  if (Number.isInteger(next) && next >= 0 && next <= 40)
                    onChange(next);
                }}
              />
            </label>
          ),
        },
        photoAnimation: {
          type: "custom",
          render: ({ value, onChange }) => (
            <AnimationSettings
              label="Photo animation"
              value={value}
              onChange={onChange}
            />
          ),
        },
      },
      resolveFields: ({ props }, { fields }) =>
        Object.fromEntries(
          Object.entries(fields).filter(
            ([key]) => key !== "swiperInterval" || props.swiperAutoplay,
          ),
        ),
      defaultProps: {
        ...photoSwiperDefaults,
        photoGap: 16,
        photoRadius: 2,
        photoAnimation: "fade-in",
      },
      render: blockRenderers.PhotoSwiper,
    },
    PageGrid: {
      label: "Page grid",
      fields: {
        ...appearance,
        selection: {
          type: "custom",
          label: "Pages",
          render: ({ value, onChange }) => (
            <PageGridSettings value={value} onChange={onChange} />
          ),
        },
        showDate: {
          type: "radio",
          label: "Show page dates",
          options: [
            { label: "Show", value: true },
            { label: "Hide", value: false },
          ],
        },
      },
      defaultProps: {
        selection: { mode: "manual", pageIds: [], categoryId: "" },
        showDate: true,
      },
      render: blockRenderers.PageGrid,
    },
    Text: {
      label: "Text",
      fields: {
        ...appearance,
        text: { type: "textarea", label: "Text content", visible: false },
        textRich: richField("Text content", "editable"),
        style: {
          type: "select",
          label: "Text style",
          visible: false,
          options: ["h1", "h2", "h3", "h4", "p", "small"].map((value) => ({
            label:
              value === "p"
                ? "Paragraph"
                : value === "small"
                  ? "Small"
                  : value.toUpperCase(),
            value,
          })),
        },
        align: alignment,
        mobileAlign: {
          type: "select",
          label: "Text alignment",
          options: [
            { label: "Same as desktop", value: "inherit" },
            { label: "Centre", value: "center" },
          ],
        },
        linkText: { type: "text", label: "Linked text", visible: false },
        destination: {
          type: "custom",
          visible: false,
          render: ({ value, onChange }) => (
            <DestinationPicker value={value} onChange={onChange} optional />
          ),
        },
      },
      defaultProps: {
        text: "Write a little memory…",
        textRich: "<p>Write a little memory…</p>",
        style: "p",
        align: "left",
        mobileAlign: "inherit",
      },
      render: blockRenderers.Text,
    },
    Banner: {
      label: "Banner",
      fields: {
        ...appearance,
        heading: { type: "text", label: "Heading", visible: false },
        headingRich: richField("Heading"),
        description: { type: "textarea", label: "Description", visible: false },
        descriptionRich: richField("Description"),
        background: backgrounds,
        align: alignment,
      },
      defaultProps: {
        heading: "A little moment, remembered",
        headingRich: "<h1>A little moment, remembered</h1>",
        descriptionRich: "<p>Tell the story behind it.</p>",
        description: "Tell the story behind it.",
        background: "transparent",
        align: "left",
      },
      render: blockRenderers.Banner,
    },
    Image: {
      label: "Image",
      fields: {
        ...appearance,
        destination: {
          type: "custom",
          label: "Image link",
          render: ({ value, onChange }) => (
            <DestinationPicker value={value} onChange={onChange} optional />
          ),
        },
        photoId: {
          type: "custom",
          label: "Photo",
          render: ({ value, onChange }) => (
            <PhotoControls field>
              <PhotoPicker value={value} onChange={onChange} />
            </PhotoControls>
          ),
        },
        alt: {
          type: "custom",
          label: "Alternative text",
          render: ({ value, onChange }) => (
            <PhotoDescriptionInput value={value} onChange={onChange} />
          ),
        },
        caption: { type: "textarea", label: "Caption", visible: false },
        captionRich: richField("Caption"),
        fit: {
          type: "select",
          label: "Photo fit",
          options: [
            { label: "Cover", value: "cover" },
            { label: "Contain", value: "contain" },
          ],
        },
        focalPoint: {
          type: "custom",
          label: "Photo framing",
          render: ({ value, onChange }) => (
            <ImageFraming value={value} onChange={onChange} />
          ),
        },
        imageMaxHeight: {
          type: "custom",
          label: "Maximum photo height",
          render: ({ value, onChange }) => (
            <BlockNumberInput
              id="image-max-height"
              label="Maximum photo height · px"
              placeholder="800"
              min={120}
              max={2000}
              value={value}
              onChange={onChange}
            />
          ),
        },
        width: {
          type: "select",
          label: "Photo width",
          options: [
            { label: "Inset", value: "inset" },
            { label: "Full width", value: "full" },
          ],
        },
      },
      defaultProps: {
        alt: "",
        caption: "",
        captionRich: "<p></p>",
        fit: "cover",
        width: "inset",
      },
      render: blockRenderers.Image,
    },
    Gallery: {
      label: "Gallery",
      fields: {
        ...appearance,
        photos: {
          type: "custom",
          label: "Gallery photos",
          render: ({ value, onChange }) => (
            <GallerySettings value={value} onChange={onChange} />
          ),
        },
      },
      defaultProps: { photos: [] },
      render: blockRenderers.Gallery,
    },
    Button: {
      label: "Button",
      fields: {
        label: { type: "text", label: "Button label", visible: false },
        labelRich: richField("Button label"),
        destination: {
          type: "custom",
          render: ({ value, onChange }) => (
            <ButtonDestination value={value} onChange={onChange} />
          ),
        },
        variant: {
          type: "select",
          label: "Appearance",
          options: [
            { label: "Primary", value: "primary" },
            { label: "Secondary", value: "secondary" },
          ],
        },
        width: {
          type: "custom",
          label: "Button width",
          render: ({ value, onChange }) => (
            <fieldset className="button-width-control">
              <legend>Button width</legend>
              <div>
                {(
                  [
                    ["fit", "Fit content"],
                    ["full", "Full width"],
                  ] as const
                ).map(([width, label]) => (
                  <Button
                    type="button"
                    key={width}
                    aria-pressed={(value ?? "fit") === width}
                    onClick={() => onChange(width)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </fieldset>
          ),
        },
        buttonColor: {
          type: "custom",
          label: "Button background",
          render: ({ value, onChange }) => (
            <BackgroundColour
              value={value}
              onChange={onChange}
              label="Button background"
              defaultLabel="Default"
            />
          ),
        },
        textColor: {
          type: "custom",
          label: "Button text colour",
          render: ({ value, onChange }) => (
            <BackgroundColour
              value={value}
              onChange={onChange}
              label="Button text colour"
              defaultLabel="Default"
            />
          ),
        },
        buttonPadding: {
          type: "custom",
          label: "Button padding",
          render: ({ value, onChange }) => (
            <BlockSpacingControl
              label="Button padding"
              description="Space between the button label and its edge."
              value={value}
              onChange={onChange}
            />
          ),
        },
        buttonRadius: {
          type: "custom",
          label: "Button corner radius",
          render: ({ value, onChange }) => (
            <ButtonRadiusControl value={value} onChange={onChange} />
          ),
        },
        align: alignment,
        ...appearance,
      },
      defaultProps: {
        label: "Explore a little more",
        labelRich: "<p>Explore a little more</p>",
        href: "",
        variant: "primary",
        width: "fit",
        align: "left",
      },
      render: blockRenderers.Button,
    },
    Section: {
      label: "Section",
      fields: {
        ...appearance,
        width: {
          type: "custom",
          label: "Section width",
          render: ({ value, onChange }) => (
            <SectionWidth value={value} onChange={onChange} />
          ),
        },
        background: {
          ...backgrounds,
          options: [
            ...backgrounds.options,
            { label: "Dark green", value: "dark-green" },
          ],
        },
        spacing,
        backgroundImage: {
          type: "custom",
          label: "Background image",
          render: ({ value, onChange }) => (
            <PhotoControls field>
              <PhotoPicker
                label="Background image"
                value={value?.photoId}
                onChange={(photoId) => onChange({ photoId })}
              />
            </PhotoControls>
          ),
        },
        contentBackground: {
          type: "custom",
          label: "Content background",
          render: ({ value, onChange }) => (
            <SectionContentBackground value={value} onChange={onChange} />
          ),
        },
        borderWidth: {
          type: "number",
          label: "Border width · px",
          min: 0,
          max: 12,
          step: 1,
        },
        borderColor: {
          type: "custom",
          label: "Border colour",
          render: ({ value, onChange }) => (
            <BackgroundColour
              label="Border colour"
              defaultLabel="Garden green"
              value={value}
              onChange={onChange}
            />
          ),
        },
        columnAlignment: {
          type: "custom",
          label: "Column content alignment",
          render: ({ value, onChange }) => (
            <SectionColumnAlignment value={value} onChange={onChange} />
          ),
        },
        content: { type: "slot", disallow: ["Section"] },
      },
      defaultProps: {
        width: "container",
        background: "transparent",
        spacing: "comfortable",
        content: [],
        columnAlignment: "top",
      },
      render: blockRenderers.Section,
    },
    Swiper: {
      label: "Swiper",
      fields: {
        ...appearance,
        slidesPerView: {
          type: "select",
          label: "Slides per view",
          options: [1, 2, 3, 4, 5, 6].map((value) => ({
            label: String(value),
            value,
          })),
        },
        mobileSlidesPerView: {
          type: "select",
          label: "Slides per view on mobile",
          options: [1, 2, 3].map((value) => ({ label: String(value), value })),
        },
        gap: { ...spacing, label: "Slide spacing" },
        content: { type: "slot", disallow: ["Section"] },
      },
      defaultProps: {
        content: [],
        slidesPerView: 3,
        mobileSlidesPerView: 1,
        gap: "comfortable",
      },
      render: blockRenderers.Swiper,
    },
    Columns: {
      label: "Columns",
      fields: {
        ...appearance,
        count: { type: "number", min: 1, max: 4, visible: false },
        ratio: {
          type: "select",
          visible: false,
          label: "Column proportions",
          options: [
            { label: "Equal", value: "equal" },
            { label: "Two to one", value: "wide-left" },
            { label: "One to two", value: "wide-right" },
          ],
        },
        gap: spacing,
        left: { type: "slot", disallow: ["Section"] },
        right: { type: "slot", disallow: ["Section"] },
        third: { type: "slot", disallow: ["Section"] },
        fourth: { type: "slot", disallow: ["Section"] },
      },
      defaultProps: {
        count: 2,
        ratio: "equal",
        gap: "comfortable",
        left: [],
        right: [],
        third: [],
        fourth: [],
      },
      render: blockRenderers.Columns,
    },
  },
};
