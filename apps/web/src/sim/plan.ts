import type { Network, PacketizeResponse, RouteResponse } from '@netsim/shared';
import { assignDistinctRoutes, enumerateRoutes, routeWeights, ROUTE_SLACK } from './routes';
import { buildTimeline, type Point, type Route, type Timeline } from './timeline';

/**
 * Share of cars that drive the selected algorithm's highlighted route (rounded up, so the
 * highlighted answer is always the majority). The rest split across nearby alternate paths.
 */
export const BFS_SHARE = 0.7;

/** True when a car should be counted as following the route shown in the route card. */
export function sameRoute(route: Route, nodeIds: readonly string[], linkIds: readonly string[]) {
  return route.nodeIds.join() === nodeIds.join() && route.linkIds.join() === linkIds.join();
}

/**
 * Builds the animation for one Send.
 *
 * BFS is the teaching answer, so `BFS_SHARE` of the cars drive the returned fewest-hop route
 * straight to the server. The others behave like packets taking different paths: each is assigned
 * a distinct nearby route (at most `ROUTE_SLACK` hops longer) weighted toward fewer hops and
 * rarely shared roads. The first car always stays on BFS so "Follow lead car" opens on the answer.
 *
 * Dijkstra and BGP keep every group on their returned route: their route card and cost comparison
 * describe one exact path, so random alternatives would make the demo disagree with the map.
 *
 * Which cars wander, their routes, departure gaps and speeds all come from `rng`, which is
 * injectable so tests can pin every choice.
 */
export function planRun(
  network: Network,
  packets: PacketizeResponse,
  route: RouteResponse,
  pos: ReadonlyMap<string, Point>,
  rng: () => number,
  burst = false,
): Timeline {
  let routes: Route[] = [];
  if (route.status === 'routed') {
    const primary: Route = { nodeIds: route.path, linkIds: route.linkPath };
    routes = packets.cars.map(() => primary);
    if ((route.algorithm ?? 'bfs') === 'bfs') {
      const others = enumerateRoutes(network, primary.linkIds.length + ROUTE_SLACK).filter(
        (r) => !sameRoute(r, primary.nodeIds, primary.linkIds),
      );
      const n = packets.cars.length;
      const wanderers = others.length > 0 ? n - Math.ceil(n * BFS_SHARE) : 0;
      if (wanderers > 0) {
        // Shuffle cars 1..n-1 (Fisher-Yates); the first car keeps BFS for the follow camera.
        const order = packets.cars.map((_, i) => i).slice(1);
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [order[i], order[j]] = [order[j]!, order[i]!];
        }
        const picks = assignDistinctRoutes(others, wanderers, rng, routeWeights(others));
        picks.forEach((r, k) => (routes[order[k]!] = r));
      }
    }
  }
  return buildTimeline(
    packets.cars,
    routes,
    pos,
    route.visitOrder.length,
    burst ? undefined : rng,
    burst ? 0 : undefined,
  );
}
