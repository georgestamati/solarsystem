// jsdom knows <dialog> but not its methods.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

// jsdom has no Web Animations; tests that need some provide their own.
Element.prototype.getAnimations = () => [];

// jsdom has no layout, so there is nothing to scroll.
Element.prototype.scrollIntoView = () => undefined;

const NO_MATCH = {
  matches: false,
  addEventListener: () => undefined,
} as unknown as MediaQueryList;
window.matchMedia = () => NO_MATCH;

// jsdom has no geometry.
globalThis.DOMRect = class {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
    readonly height: number,
  ) {}
} as typeof DOMRect;
