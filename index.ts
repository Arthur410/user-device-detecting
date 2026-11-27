import { ref } from "vue";
import { DeviceType } from "./DeviceType";
import { InteractionType } from "./InteractionType";
import { OrientationType } from "./OrientationType";

export { DeviceType, InteractionType, OrientationType };

export class AppDeviceDetect {
  private readonly interaction = ref(InteractionType.State.Unknown);
  private readonly orientation = ref(OrientationType.State.Unknown);
  private readonly device = ref(DeviceType.State.Unknown);

  private browser?: Window;
  private portrait?: MediaQueryList;
  private landscape?: MediaQueryList;

  constructor() {
    this.start();
  }

  get InteractionType(): InteractionType.State {
    return this.interaction.value;
  }

  get OrientationType(): OrientationType.State {
    return this.orientation.value;
  }

  get DeviceType(): DeviceType.State {
    return this.device.value;
  }

  start(): void {
    if (this.browser || typeof window === "undefined") return;

    const browser = window;
    this.browser = browser;
    this.interaction.value = InteractionType.State.Unknown;
    this.device.value = this.defineDeviceType(browser.navigator.userAgent);
    this.portrait = browser.matchMedia?.("(orientation: portrait)");
    this.landscape = browser.matchMedia?.("(orientation: landscape)");
    this.updateOrientation();
    this.portrait?.addEventListener?.("change", this.updateOrientation);
    this.landscape?.addEventListener?.("change", this.updateOrientation);

    this.defineTouchscreen();
    if (typeof browser.PointerEvent === "function") {
      browser.addEventListener("pointerdown", this.detectPointer, { passive: true });
      browser.addEventListener("pointermove", this.detectPointer, { passive: true });
    } else {
      browser.addEventListener("touchstart", this.detectTouch, { passive: true });
      browser.addEventListener("mousemove", this.detectMouse, { passive: true });
    }
  }

  dispose(): void {
    const browser = this.browser;
    if (!browser) return;

    browser.removeEventListener("pointerdown", this.detectPointer);
    browser.removeEventListener("pointermove", this.detectPointer);
    browser.removeEventListener("touchstart", this.detectTouch);
    browser.removeEventListener("mousemove", this.detectMouse);
    this.portrait?.removeEventListener?.("change", this.updateOrientation);
    this.landscape?.removeEventListener?.("change", this.updateOrientation);
    this.portrait = undefined;
    this.landscape = undefined;
    this.browser = undefined;
  }

  defineTouchscreen(): void {
    const browser = this.browser;
    if (!browser) return;

    if ("maxTouchPoints" in browser.navigator) {
      // If the browser reports touch points, use that capability directly.
      if (browser.navigator.maxTouchPoints > 0) this.detectTouch();
    } else if (browser.matchMedia?.("(any-pointer: coarse)").matches) {
      // A coarse pointer usually indicates a touchscreen.
      this.detectTouch();
    } else if ("TouchEvent" in browser || "ontouchstart" in browser) {
      // Last resort: check for exposed touch events.
      this.detectTouch();
    }
  }

  private readonly detectPointer = (event: PointerEvent): void => {
    if (event.pointerType === "touch") this.detectTouch();
    if (event.pointerType === "mouse") this.detectMouse();
  };

  private readonly detectTouch = (): void => {
    this.recordInteraction(InteractionType.State.Touch);
  };

  private readonly detectMouse = (event?: MouseEvent): void => {
    const capabilities = event && "sourceCapabilities" in event ? event.sourceCapabilities : null;
    if (typeof capabilities === "object" && capabilities !== null &&
        "firesTouchEvents" in capabilities && capabilities.firesTouchEvents === true) {
      return;
    }
    this.recordInteraction(InteractionType.State.Mouse);
  };

  private recordInteraction(type: InteractionType.State.Touch | InteractionType.State.Mouse): void {
    const current = this.interaction.value;
    if (current === InteractionType.State.Both || current === type) return;
    this.interaction.value = current === InteractionType.State.Unknown ? type : InteractionType.State.Both;
  }

  private defineDeviceType(userAgent: string): DeviceType.State {
    if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(userAgent)) {
      return DeviceType.State.Tab;
    }
    if (/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(userAgent)) {
      return DeviceType.State.Phone;
    }
    return DeviceType.State.Desktop;
  }

  private readonly updateOrientation = (): void => {
    if (this.portrait?.matches) {
      this.orientation.value = OrientationType.State.Portrait;
    } else if (this.landscape?.matches) {
      this.orientation.value = OrientationType.State.Landscape;
    } else {
      this.orientation.value = OrientationType.State.Unknown;
    }
  };
}
