import { Button } from "./ui/button";
import { PhotoGallery } from "./photo-gallery";
import { PageGrid } from "./page-grid";
import { responsivePhotoSources } from "@/lib/media";
import { leadingPhotoSources } from "@/lib/page-image-priority";
import { AnimatedBlock } from "./animated-block";
import { destinationHref, type Destination } from "@/lib/destinations";
import { PhotoImage } from "./photo-image";
import { imageFramingStyle } from "@/lib/image-framing";
import { photoDescription } from "@/lib/photo-description";
import { StandalonePhoto } from "./standalone-photo";
import { GardenDivider } from "./garden-divider";
import { SwiperViewport } from "./swiper-viewport";
import { LiveCountUp } from "./live-count-up";
import { validCountUpDate } from "@/lib/live-count-up";
import { CustomEmbed } from "./custom-embed";
import { PhotoGridBlock } from "./photo-grid-block";
import { PhotoSwiperBlock } from "./photo-swiper-block";
import type { CSSProperties, ReactNode, ComponentType } from "react";
import type { Config, PuckContext } from "@puckeditor/core";
import type { GardenBlocks, Appearance } from "./garden-block-types";
type Renderers = {
  [K in keyof GardenBlocks]: Config<GardenBlocks>["components"][K]["render"];
};
type RichContentProps = {
  id: string;
  puck: PuckContext;
  type: string;
  children: ReactNode;
};
export type GardenRenderAdapters = {
  RichContent?: ComponentType<RichContentProps>;
  ImageControls?: ComponentType<{ id: string; hasPhoto: boolean }>;
  GridCanvas?: ComponentType<
    GardenBlocks["PhotoGrid"] & { id: string; editing: boolean }
  >;
  PhotoSwiperCanvas?: ComponentType<
    GardenBlocks["PhotoSwiper"] & { id: string; editing: boolean }
  >;
};
function PlainContent({ children }: RichContentProps) {
  return children;
}
function NoImageControls() {
  return null;
}
function PublicGrid({
  id,
  initialPhotos,
  photosUrl,
  maxColumns,
  photoGap,
  photoRadius,
  photoAnimation,
}: GardenBlocks["PhotoGrid"] & { id: string; editing: boolean }) {
  return (
    <PhotoGridBlock
      key={photosUrl ?? id}
      initial={initialPhotos}
      url={photosUrl}
      maxColumns={maxColumns}
      gap={photoGap}
      radius={photoRadius}
      photoAnimation={photoAnimation}
    />
  );
}
function PublicPhotoSwiper({
  id,
  initialPhotos,
  photosUrl,
  photoGap,
  photoRadius,
  photoAnimation,
  ...options
}: GardenBlocks["PhotoSwiper"] & { id: string; editing: boolean }) {
  return (
    <PhotoSwiperBlock
      key={photosUrl ?? id}
      initial={initialPhotos}
      url={photosUrl}
      gap={photoGap}
      radius={photoRadius}
      photoAnimation={photoAnimation}
      {...options}
    />
  );
}
function blockStyle(value: Appearance): CSSProperties {
  return {
    backgroundColor: value.backgroundColor || undefined,
    paddingTop: value.paddingSides?.top ?? value.padding,
    paddingRight: value.paddingSides?.right ?? value.padding,
    paddingBottom: value.paddingSides?.bottom ?? value.padding,
    paddingLeft: value.paddingSides?.left ?? value.padding,
    marginTop: value.marginSides?.top,
    marginRight: value.marginSides?.right,
    marginBottom: value.marginSides?.bottom,
    marginLeft: value.marginSides?.left,
    borderRadius: value.radius,
  };
}
function ImageLink({
  children,
  destination,
  editing,
  alt,
  photoId,
  caption,
}: {
  children: ReactNode;
  destination?: Destination | null;
  editing: boolean;
  alt: string;
  photoId?: string;
  caption?: string;
}) {
  const href = destinationHref(destination ?? undefined);
  if (!editing && photoId)
    return (
      <StandalonePhoto
        photoId={photoId}
        alt={alt}
        caption={caption}
        href={href}
      >
        {children}
      </StandalonePhoto>
    );
  return href && !editing ? (
    <a
      className="garden-image-link"
      href={href}
      aria-label={alt || "Open image link"}
    >
      {children}
    </a>
  ) : (
    <>{children}</>
  );
}

// Shared markup; editor-only controls are supplied by the editor configuration.
export function createGardenRenderers(
  adapters: GardenRenderAdapters = {},
  leadingImageId?: string,
  leadingSectionIds: readonly string[] = [],
): Renderers {
  const {
    RichContent = PlainContent,
    ImageControls = NoImageControls,
    GridCanvas = PublicGrid,
    PhotoSwiperCanvas = PublicPhotoSwiper,
  } = adapters;
  return {
    Divider: ({ puck, dividerIcon, dividerEmoji, ...surface }) => (
      <AnimatedBlock
        animation={surface.animation}
        editing={puck.isEditing}
        className="garden-block garden-divider-block"
        style={blockStyle(surface)}
      >
        <GardenDivider icon={dividerIcon} emoji={dividerEmoji} />
      </AnimatedBlock>
    ),
    LiveCountUp: ({ puck, startDate, ...props }) =>
      validCountUpDate(startDate) ? (
        <AnimatedBlock
          animation={props.animation}
          editing={puck.isEditing}
          className="garden-block"
          style={blockStyle(props)}
        >
          <LiveCountUp {...props} startDate={startDate} />
        </AnimatedBlock>
      ) : puck.isEditing ? (
        <div className="garden-block">
          <p className="muted">Set a start date to show the counter.</p>
        </div>
      ) : (
        <></>
      ),
    CustomEmbed: ({ puck, ...props }) =>
      puck.isEditing || props.embedCode?.trim() ? (
        <AnimatedBlock
          animation={props.animation}
          editing={puck.isEditing}
          className="garden-block"
          style={blockStyle(props)}
        >
          <CustomEmbed {...props} editing={puck.isEditing} />
        </AnimatedBlock>
      ) : (
        <></>
      ),
    PhotoGrid: ({ puck, ...props }) => (
      <AnimatedBlock
        animation={props.animation}
        editing={puck.isEditing}
        className="garden-block garden-photo-grid-block"
        style={blockStyle(props)}
      >
        <GridCanvas {...props} editing={puck.isEditing} />
      </AnimatedBlock>
    ),
    PhotoSwiper: ({ puck, ...props }) => (
      <AnimatedBlock
        animation={props.animation}
        editing={puck.isEditing}
        className="garden-block garden-photo-swiper-block"
        style={blockStyle(props)}
      >
        <PhotoSwiperCanvas {...props} editing={puck.isEditing} />
      </AnimatedBlock>
    ),
    PageGrid: ({ selection, showDate, cards, puck, ...surface }) => (
      <AnimatedBlock
        animation={surface.animation}
        editing={puck.isEditing}
        style={blockStyle(surface)}
      >
        <PageGrid selection={selection} showDate={showDate} cards={cards} />
      </AnimatedBlock>
    ),
    Text: ({
      id,
      puck,
      text,
      textRich,
      style,
      align,
      mobileAlign,
      linkText,
      destination,
      ...surface
    }) => {
      const href = destinationHref(destination ?? undefined);
      const start = linkText ? text.indexOf(linkText) : -1;
      const Tag = style;
      return (
        <AnimatedBlock
          animation={surface.animation}
          editing={puck.isEditing}
          className="garden-block garden-text"
          data-mobile-align={mobileAlign}
          style={{ textAlign: align, ...blockStyle(surface) }}
        >
          <RichContent id={id} puck={puck} type="Text">
            {textRich !== undefined ? (
              <div className="text-block garden-rich-text">{textRich}</div>
            ) : (
              <Tag className="text-block">
                {href && linkText && start >= 0 ? (
                  <>
                    {text.slice(0, start)}
                    <a href={href}>{linkText}</a>
                    {text.slice(start + linkText.length)}
                  </>
                ) : (
                  text
                )}
              </Tag>
            )}
          </RichContent>
        </AnimatedBlock>
      );
    },
    Banner: ({
      id,
      puck,
      heading,
      headingRich,
      description,
      descriptionRich,
      background,
      align,
      ...surface
    }) => (
      <AnimatedBlock
        as="header"
        animation={surface.animation}
        editing={puck.isEditing}
        className={"garden-banner garden-tone-" + (background ?? "transparent")}
        style={{ textAlign: align, ...blockStyle(surface) }}
      >
        <p className="eyebrow">Our memory garden</p>
        <RichContent id={id} puck={puck} type="Banner">
          {headingRich !== undefined ? (
            <div className="garden-rich-text">{headingRich}</div>
          ) : (
            <h1>{heading}</h1>
          )}
          {descriptionRich !== undefined ? (
            <div className="garden-rich-text">{descriptionRich}</div>
          ) : (
            <p>{description}</p>
          )}
        </RichContent>
      </AnimatedBlock>
    ),
    Image: ({
      id,
      photoId,
      destination,
      alt,
      caption,
      captionRich,
      fit,
      width,
      focalPoint,
      imageMaxHeight,
      puck,
      ...surface
    }) => (
      <AnimatedBlock
        as="figure"
        animation={
          !puck.isEditing && id === leadingImageId ? "none" : surface.animation
        }
        editing={puck.isEditing}
        className={"garden-image garden-image-" + (width ?? "inset")}
        style={
          {
            ...blockStyle(surface),
            ...imageFramingStyle(focalPoint, imageMaxHeight),
          } as CSSProperties
        }
      >
        <ImageLink
          destination={destination}
          editing={puck.isEditing}
          alt={photoDescription(alt, caption) ?? ""}
          photoId={photoId}
          caption={caption}
        >
          {photoId ? (
            <PhotoImage
              embedded
              className={"garden-photo garden-fit-" + (fit ?? "cover")}
              {...(!puck.isEditing && id === leadingImageId
                ? leadingPhotoSources(photoId)
                : responsivePhotoSources(photoId, "100vw"))}
              loading={
                !puck.isEditing && id === leadingImageId ? "eager" : "lazy"
              }
              fetchPriority={
                !puck.isEditing && id === leadingImageId ? "high" : undefined
              }
              decoding="async"
              alt={photoDescription(alt, caption) ?? "Photo"}
            />
          ) : (
            <div
              role="img"
              aria-label={alt || "Photo placeholder"}
              className={
                "garden-photo-placeholder garden-fit-" + (fit ?? "cover")
              }
            >
              <svg viewBox="0 0 200 150" aria-hidden="true">
                <path
                  d="M100 140V60M100 100C40 100 35 55 35 55c50-5 65 45 65 45ZM100 80c55 0 65-50 65-50-50-5-65 50-65 50ZM100 60C60 40 85 10 85 10s35 20 15 50Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                />
              </svg>
              <span>Photo placeholder</span>
            </div>
          )}
        </ImageLink>
        {puck.isEditing && (
          <ImageControls id={id} hasPhoto={Boolean(photoId)} />
        )}
        <RichContent id={id} puck={puck} type="Image">
          {captionRich !== undefined ? (
            <figcaption className="garden-rich-text">{captionRich}</figcaption>
          ) : (
            caption && <figcaption>{caption}</figcaption>
          )}
        </RichContent>
      </AnimatedBlock>
    ),
    Gallery: ({ photos, puck, ...surface }) => (
      <AnimatedBlock
        animation={surface.animation}
        editing={puck.isEditing}
        style={blockStyle(surface)}
      >
        <PhotoGallery photos={photos} />
      </AnimatedBlock>
    ),
    Button: ({
      id,
      puck,
      label,
      labelRich,
      href,
      destination,
      variant,
      align,
      width,
      buttonColor,
      textColor,
      buttonPadding,
      buttonRadius,
      ...surface
    }) => {
      const target = destinationHref(destination, href);
      const Element = target ? "a" : "span";
      return (
        <AnimatedBlock
          animation={surface.animation}
          editing={puck.isEditing}
          className="garden-block garden-button-block"
          style={{ textAlign: align, ...blockStyle(surface) }}
        >
          <Button asChild className={"button " + (variant ?? "primary")}>
            <Element
              style={{
                cursor: target ? undefined : "default",
                width: width === "full" ? "100%" : undefined,
                backgroundColor: buttonColor || undefined,
                borderColor: buttonColor || undefined,
                color: textColor || undefined,
                paddingTop: buttonPadding?.top,
                paddingRight: buttonPadding?.right,
                paddingBottom: buttonPadding?.bottom,
                paddingLeft: buttonPadding?.left,
                borderRadius: buttonRadius,
              }}
              href={target}
            >
              <RichContent id={id} puck={puck} type="Button">
                {labelRich !== undefined ? (
                  <span className="garden-rich-text">{labelRich}</span>
                ) : (
                  label
                )}
              </RichContent>
            </Element>
          </Button>
        </AnimatedBlock>
      );
    },
    Section: ({
      id,
      width,
      puck,
      background,
      spacing: space,
      content: Content,
      backgroundImage,
      contentBackground,
      borderWidth,
      borderColor,
      columnAlignment,
      ...surface
    }) => (
      <AnimatedBlock
        as="section"
        animation={
          !puck.isEditing &&
          (id === leadingImageId || leadingSectionIds.includes(id))
            ? "none"
            : surface.animation
        }
        editing={puck.isEditing}
        className={
          "garden-section garden-tone-" +
          (background ?? "transparent") +
          " garden-space-" +
          (space ?? "comfortable") +
          (width === "full" ? " garden-section-full" : "")
        }
        style={
          {
            ...blockStyle(surface),
            ...(width === "full"
              ? { paddingLeft: 0, paddingRight: 0, "--gutter": "0px" }
              : {}),
            border: borderWidth
              ? `${borderWidth}px solid ${borderColor || "#304337"}`
              : undefined,
            "--section-column-alignment":
              columnAlignment === "center"
                ? "center"
                : columnAlignment === "bottom"
                  ? "end"
                  : "start",
          } as CSSProperties
        }
      >
        {backgroundImage?.photoId && (
          <img
            className="garden-section-photo"
            {...(!puck.isEditing && id === leadingImageId
              ? leadingPhotoSources(backgroundImage.photoId)
              : responsivePhotoSources(backgroundImage.photoId, "100vw"))}
            loading={
              !puck.isEditing && id === leadingImageId ? "eager" : "lazy"
            }
            fetchPriority={
              !puck.isEditing && id === leadingImageId ? "high" : undefined
            }
            decoding="async"
            alt=""
          />
        )}
        {/* Slot callbacks change with their content; invoking them keeps child editors mounted. */}
        <div
          className={
            contentBackground?.mode === "auto" ||
            (contentBackground?.mode === "custom" && !contentBackground.colour)
              ? "garden-section-content garden-section-paper-content"
              : "garden-section-content"
          }
          style={{
            backgroundColor:
              contentBackground?.mode === "auto"
                ? "var(--paper)"
                : contentBackground?.mode === "custom"
                  ? contentBackground.colour || "var(--paper)"
                  : undefined,
          }}
        >
          {Content({ minEmptyHeight: 100 })}
        </div>
      </AnimatedBlock>
    ),
    Swiper: ({
      content: Content,
      slidesPerView = 3,
      mobileSlidesPerView = 1,
      gap,
      puck,
      ...surface
    }) => {
      const slides = Content({
        className: "garden-swiper-track",
        minEmptyHeight: 104,
      });
      return (
        <AnimatedBlock
          animation={surface.animation}
          editing={puck.isEditing}
          className={
            puck.isEditing
              ? "garden-block garden-swiper garden-swiper-editing"
              : "garden-block garden-swiper"
          }
          style={
            {
              ...blockStyle(surface),
              "--swiper-desktop": slidesPerView,
              "--swiper-mobile": mobileSlidesPerView,
              "--swiper-gap":
                gap === "compact"
                  ? "8px"
                  : gap === "spacious"
                    ? "28px"
                    : "16px",
            } as CSSProperties
          }
        >
          {puck.isEditing ? slides : <SwiperViewport>{slides}</SwiperViewport>}
        </AnimatedBlock>
      );
    },
    Columns: ({
      count = 2,
      ratio,
      gap,
      left: Left,
      right: Right,
      third: Third,
      fourth: Fourth,
      puck,
      ...surface
    }) => (
      <AnimatedBlock
        animation={surface.animation}
        editing={puck.isEditing}
        className={
          "garden-columns garden-columns-" +
          (ratio ?? "equal") +
          " garden-gap-" +
          (gap ?? "comfortable") +
          " garden-columns-count-" +
          count
        }
        style={blockStyle(surface)}
      >
        <div>{Left({ minEmptyHeight: 120 })}</div>
        {count > 1 && <div>{Right({ minEmptyHeight: 120 })}</div>}
        {count > 2 && Third && <div>{Third({ minEmptyHeight: 120 })}</div>}
        {count > 3 && Fourth && <div>{Fourth({ minEmptyHeight: 120 })}</div>}
      </AnimatedBlock>
    ),
  };
}
