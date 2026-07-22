type SelectionPayload = {
  container: HTMLElement | null;
  imageSizes: Map<HTMLImageElement, { width: number; height: number }>;
};

const getImagesInRange = (range: Range): HTMLImageElement[] => {
  const root = range.commonAncestorContainer;
  const scope =
    root.nodeType === Node.ELEMENT_NODE
      ? (root as Element)
      : root.parentElement;

  if (!scope) {
    return [];
  }

  return [...scope.querySelectorAll("img")].filter((image) => range.intersectsNode(image));
};

export const collectSelection = (): SelectionPayload => {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return { container: null, imageSizes: new Map() };
  }

  const container = document.createElement("div");
  const orderedSizes: Array<{ width: number; height: number }> = [];

  for (let index = 0; index < selection.rangeCount; index += 1) {
    const range = selection.getRangeAt(index);
    const liveImages = getImagesInRange(range);

    liveImages.forEach((image) => {
      const rect = image.getBoundingClientRect();
      orderedSizes.push({
        width: rect.width || image.width || 0,
        height: rect.height || image.height || 0,
      });
    });

    container.appendChild(range.cloneContents());
  }

  const remapped = new Map<HTMLImageElement, { width: number; height: number }>();
  [...container.querySelectorAll("img")].forEach((image, index) => {
    const size = orderedSizes[index];
    if (size) {
      remapped.set(image, size);
    }
  });

  return { container, imageSizes: remapped };
};
