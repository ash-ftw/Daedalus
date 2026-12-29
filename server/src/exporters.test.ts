import assert from "node:assert/strict";
import test from "node:test";
import type { BoardSnapshot } from "../../shared/src/types";
import { boardToSvg } from "./exporters";

function boardWith(objects: BoardSnapshot["objects"]): BoardSnapshot {
  return {
    roomId: "room-1",
    boardName: "Test Board",
    tags: [],
    helpRequested: false,
    objects,
    version: 1,
    updatedAt: new Date().toISOString(),
    participants: [],
    analyses: [],
    chat: [],
    comments: [],
    versions: []
  };
}

function svgSize(svg: string) {
  const width = Number(svg.match(/\bwidth="(\d+)"/)?.[1]);
  const height = Number(svg.match(/\bheight="(\d+)"/)?.[1]);
  return { width, height };
}

test("includes line endpoints in the exported SVG size", () => {
  const svg = boardToSvg(
    boardWith([
      {
        objectId: "line-1",
        objectType: "line",
        x1: 0,
        y1: 0,
        x2: 2000,
        y2: 1500
      }
    ])
  );
  const { width, height } = svgSize(svg);

  assert.ok(width >= 2000, `expected width to cover x=2000, got ${width}`);
  assert.ok(height >= 1500, `expected height to cover y=1500, got ${height}`);
});

test("keeps the minimum 960 by 640 size for a small board", () => {
  const svg = boardToSvg(
    boardWith([
      {
        objectId: "rect-1",
        objectType: "rectangle",
        left: 10,
        top: 10,
        width: 100,
        height: 60
      }
    ])
  );
  const { width, height } = svgSize(svg);

  assert.equal(width, 960);
  assert.equal(height, 640);
});
