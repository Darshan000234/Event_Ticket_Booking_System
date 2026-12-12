import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Simulate opening and closing native dialogs in jsdom.
// Real browser focus containment is verified separately.
Object.defineProperties(
    HTMLDialogElement.prototype,
    {
        showModal: {
            configurable: true,
            writable: true,

            value: function () {
                this.setAttribute("open", "");
            }
        },

        close: {
            configurable: true,
            writable: true,

            value: function () {
                this.removeAttribute("open");
            }
        }
    }
);

afterEach(() => {
    cleanup();
    sessionStorage.clear();
});