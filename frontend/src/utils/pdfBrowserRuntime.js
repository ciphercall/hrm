import { Buffer } from "buffer";

// Font parsing in the PDF renderer requires Buffer in browser builds.
if (typeof globalThis.Buffer === "undefined") globalThis.Buffer = Buffer;
