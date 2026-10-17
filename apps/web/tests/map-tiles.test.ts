import { describe, expect, it } from "vitest";
import { project, TILE, tileGrid, toPixel, type MapView } from "@/lib/expose/map";

const view: MapView = { center: { lat: 52.52, lng: 13.405 }, zoom: 14, width: 640, height: 360 };
const TEMPLATE = "https://tile.osm/{z}/{x}/{y}.png";

describe("tileGrid", () => {
  it("covers the whole viewport with 256px tiles at the view's zoom", () => {
    const tiles = tileGrid(view, TEMPLATE);
    expect(tiles.length).toBeGreaterThan(0);
    // left/top edges reached at or before 0, right/bottom edges reached at or after the viewport size
    expect(Math.min(...tiles.map((t) => t.x))).toBeLessThanOrEqual(0);
    expect(Math.min(...tiles.map((t) => t.y))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map((t) => t.x + TILE))).toBeGreaterThanOrEqual(view.width);
    expect(Math.max(...tiles.map((t) => t.y + TILE))).toBeGreaterThanOrEqual(view.height);
  });

  it("fills the {z}/{x}/{y} template with the integer zoom", () => {
    const t = tileGrid(view, TEMPLATE)[0];
    expect(t.url).toMatch(/^https:\/\/tile\.osm\/14\/\d+\/\d+\.png$/);
  });

  it("places tiles so a point's tile aligns with its toPixel position", () => {
    // the tile the map centre falls in must sit under the centre of the viewport
    const tiles = tileGrid(view, TEMPLATE);
    const c = project(view.center.lat, view.center.lng, view.zoom);
    const centrePx = toPixel(view, view.center); // ~ (320, 180)
    const tx = Math.floor(c.x / TILE) * TILE - (c.x - view.width / 2);
    const owner = tiles.find((t) => t.x === Math.round(tx));
    expect(owner).toBeDefined();
    expect(centrePx.x).toBeCloseTo(view.width / 2, 1);
    expect(centrePx.y).toBeCloseTo(view.height / 2, 1);
  });

  it("wraps tile x across the antimeridian and never emits y outside [0, 2^z)", () => {
    const edge: MapView = { center: { lat: 0, lng: 179.99 }, zoom: 3, width: 640, height: 360 };
    const n = Math.pow(2, 3);
    for (const t of tileGrid(edge, TEMPLATE)) {
      const [, , x, y] = t.url.match(/\/(\d+)\/(\d+)\/(\d+)\.png$/)!.map(Number);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(n);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(n);
    }
  });
});
