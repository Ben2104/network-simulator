import { describe, expect, it } from 'vitest';
import { project, toCarPlan, type Network, type RouteResponse } from '@netsim/shared';
import mockNetwork from '@netsim/shared/mocks/network.json';
import { rng } from '../scene3d/world';
import { BFS_SHARE, planRun } from './plan';
import { ROUTE_SLACK } from './routes';

const network = mockNetwork as Network;
const pos = new Map(network.nodes.map((n) => [n.id, project(n.lat, n.lon)]));
const packets = toCarPlan(10_000_000);
// The default 9-hop BFS answer (docs/architecture.md, demo routes).
const path = [
  'csulb',
  'el-segundo',
  'slo',
  'san-jose',
  'oakland',
  'redding',
  'medford',
  'eugene',
  'bend',
  'oregon-dc',
];
const linkBetween = (net: Network, a: string, b: string) =>
  net.links.find((l) => (l.source === a && l.target === b) || (l.target === a && l.source === b));
const bfs: RouteResponse = {
  status: 'routed',
  visitOrder: [],
  path,
  linkPath: path.slice(1).map((id, i) => linkBetween(network, path[i]!, id)!.id),
};
const key = (nodeIds: readonly string[], linkIds: readonly string[]) =>
  `${nodeIds.join('>')}|${linkIds.join('>')}`;
const primaryKey = key(bfs.path, bfs.linkPath);

describe('planRun', () => {
  it('sends most groups along the BFS route and splits the rest across nearby alternates', () => {
    const expectedPrimary = Math.ceil(packets.cars.length * BFS_SHARE);
    for (let seed = 1; seed <= 20; seed++) {
      const tl = planRun(network, packets, bfs, pos, rng(seed));
      expect(tl.plans).toHaveLength(30);
      const primary = tl.plans.filter((p) => key(p.route.nodeIds, p.route.linkIds) === primaryKey);
      expect(primary).toHaveLength(expectedPrimary);
      // The first car stays on BFS so "Follow lead car" opens on the answer.
      expect(key(tl.plans[0]!.route.nodeIds, tl.plans[0]!.route.linkIds)).toBe(primaryKey);

      const alternates = tl.plans
        .filter((p) => key(p.route.nodeIds, p.route.linkIds) !== primaryKey)
        .map((p) => p.route);
      // Distinct alternates make the transfer visibly take several pathways at once.
      expect(new Set(alternates.map((r) => key(r.nodeIds, r.linkIds))).size).toBe(
        alternates.length,
      );
      expect(new Set(alternates.map((r) => key(r.nodeIds, r.linkIds))).size).toBeGreaterThan(1);
      for (const route of alternates) {
        expect(route.linkIds.length).toBeGreaterThanOrEqual(bfs.linkPath.length);
        expect(route.linkIds.length).toBeLessThanOrEqual(bfs.linkPath.length + ROUTE_SLACK);
      }
    }
  });

  it.each(['dijkstra', 'bgp'] as const)(
    'keeps every group on the returned route for %s',
    (algorithm) => {
      for (let seed = 1; seed <= 5; seed++) {
        const tl = planRun(network, packets, { ...bfs, algorithm }, pos, rng(seed));
        expect(tl.plans).toHaveLength(30);
        for (const p of tl.plans) expect(key(p.route.nodeIds, p.route.linkIds)).toBe(primaryKey);
      }
    },
  );

  it('treats a response without an algorithm as BFS', () => {
    const tl = planRun(network, packets, bfs, pos, rng(3));
    expect(tl.plans.some((p) => key(p.route.nodeIds, p.route.linkIds) !== primaryKey)).toBe(true);
  });

  it('reproduces the same animation for the same seed', () => {
    expect(planRun(network, packets, bfs, pos, rng(42))).toEqual(
      planRun(network, packets, bfs, pos, rng(42)),
    );
  });

  it('varies departure gaps while preserving the route mix', () => {
    const tl = planRun(network, packets, bfs, pos, rng(7));
    const gaps = tl.plans.slice(1).map((p, i) => p.departAt - tl.plans[i]!.departAt);
    expect(new Set(gaps.map((g) => g.toFixed(3))).size).toBeGreaterThan(1);
    for (const gap of gaps) expect(gap).toBeGreaterThan(0);
    expect(
      tl.plans.filter((p) => key(p.route.nodeIds, p.route.linkIds) === primaryKey),
    ).toHaveLength(Math.ceil(packets.cars.length * BFS_SHARE));
  });

  it.each(['bfs', 'dijkstra', 'bgp'] as const)(
    'plans no driving when %s found no route',
    (algorithm) => {
      const tl = planRun(
        network,
        packets,
        { ...bfs, algorithm, status: 'unreachable', path: [], linkPath: [] },
        pos,
        rng(1),
      );
      expect(tl.plans).toEqual([]);
    },
  );
});
