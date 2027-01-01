// The application only consumes these interfaces from the upstream project.
// esbuild resolves the two aliases without importing the chat SDK's type graph.
declare module "cadam-customizer" {
  export default function parseParameters(source: string): {
    name: string;
    displayName: string;
    type: string;
    value: unknown;
    group?: string;
    options: { value: string | number; label?: string }[];
    range: { min?: number; max?: number; step?: number };
  }[];
}
declare module "cadam-viewer" {
  import type { Group } from "three";
  export function buildColoredGroupFromOff(
    text: string,
    fallback: number,
  ): Group | null;
  export function disposeColoredGroup(group: Group): void;
}
declare module "*.scad" {
  const source: string;
  export default source;
}
declare module "*.wasm" {
  const bytes: Uint8Array;
  export default bytes;
}
declare module "*.ttf" {
  const bytes: Uint8Array;
  export default bytes;
}
declare module "*.zip" {
  const bytes: Uint8Array;
  export default bytes;
}
