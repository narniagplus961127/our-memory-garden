// Browser documents (including editor frames) own their own reveal observer.
// A long photo page shares one observer and one motion-preference listener.
type RevealGroup = { watch: (element: HTMLElement) => () => void };
const groups = new WeakMap<Document, RevealGroup>();

function createGroup(document: Document): RevealGroup {
  const view = document.defaultView!;
  const preference = view.matchMedia("(prefers-reduced-motion: reduce)");
  const pending = new Map<HTMLElement, () => void>();
  const observer = new view.IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) finish(entry.target as HTMLElement, true);
    },
    { threshold: 0.01, rootMargin: "0px 0px 120px 0px" },
  );
  function finish(element: HTMLElement, animate: boolean) {
    const focus = pending.get(element);
    if (!focus) return;
    pending.delete(element);
    observer.unobserve(element);
    element.removeEventListener("focusin", focus);
    if (animate && !preference.matches) element.dataset.motion = "enter";
    else delete element.dataset.motion;
    if (!pending.size) {
      observer.disconnect();
      preference.removeEventListener("change", motionChanged);
      if (groups.get(document) === group) groups.delete(document);
    }
  }
  function motionChanged() {
    if (preference.matches)
      for (const element of pending.keys()) finish(element, false);
  }
  preference.addEventListener("change", motionChanged);
  const group: RevealGroup = {
    watch(element) {
      const focus = () => finish(element, false);
      pending.set(element, focus);
      element.dataset.motion = "pending";
      element.addEventListener("focusin", focus);
      observer.observe(element);
      return () => {
        finish(element, false);
        delete element.dataset.motion;
      };
    },
  };
  return group;
}

export function observeBlockReveal(element: HTMLElement) {
  const document = element.ownerDocument;
  const view = document.defaultView;
  if (
    !view ||
    !("IntersectionObserver" in view) ||
    view.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const box = element.getBoundingClientRect();
  // Opening a page must never fade or move content already visible.
  if (box.top < view.innerHeight && box.bottom > 0) return;
  let group = groups.get(document);
  if (!group) {
    group = createGroup(document);
    groups.set(document, group);
  }
  return group.watch(element);
}
