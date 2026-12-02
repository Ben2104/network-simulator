import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { toCarPlan, type Network, type RouteResponse } from '@netsim/shared';
import mockNetwork from '@netsim/shared/mocks/network.json';
import { Dropzone } from './Dropzone';
import { YourFile, SendPlayback, RouteCard } from './Sidebar';
import { RoutingControls } from './RoutingControls';
import { RoadEditor } from './RoadEditor';

const noop = () => {};

// A deliberately narrow static-markup check, not an accessibility-tree engine.
// Hidden file inputs are activated through the named Dropzone button.
function controlNames(node: ReactNode) {
  const html = renderToStaticMarkup(node);
  const text = (value: string) => value.replace(/<[^>]*>/g, '').trim();
  const labels = new Map(
    [...html.matchAll(/<label[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/label>/g)].map(
      ([, id, content]) => [id, text(content ?? '')],
    ),
  );
  const controls =
    /<(button|select|textarea)\b([^>]*)>([\s\S]*?)<\/\1>|<(div)\b([^>]*role="button"[^>]*)>([\s\S]*?)<\/div>/g;
  return [...html.matchAll(controls)].map((match) => {
    const [, nativeTag, nativeAttrs, nativeContent, roleTag, roleAttrs, roleContent] = match;
    const tag = nativeTag ?? roleTag;
    const attrs = nativeAttrs ?? roleAttrs ?? '';
    const content = nativeContent ?? roleContent ?? '';
    const explicit = attrs.match(/aria-label="([^"]*)"/)?.[1];
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const result =
      explicit ??
      (id ? labels.get(id) : undefined) ??
      (tag === 'button' || tag === 'div' ? text(content) : '');
    expect(result, `Unnamed ${tag}: ${attrs}`).not.toBe('');
    return result;
  });
}

describe('static accessible names (keyboard behavior is audited separately)', () => {
  it('rejects unnamed controls', () => {
    expect(() => controlNames(<button type="button" />)).toThrow('Unnamed button');
    expect(() =>
      controlNames(
        <select>
          <option>Not a label</option>
        </select>,
      ),
    ).toThrow('Unnamed select');
  });

  it.each([false, true])('names the Dropzone upload button, disabled=%s', (disabled) => {
    expect(controlNames(<Dropzone disabled={disabled} onUploaded={noop} />)).toEqual([
      expect.stringContaining('Drag &amp; drop a file'),
    ]);
  });

  it('names the Sidebar message and file controls', () => {
    const common = {
      phase: 'idle' as const,
      inputError: null,
      onFile: noop,
      onUploaded: noop,
      onMessage: noop,
      onClear: noop,
    };
    expect(controlNames(<YourFile {...common} upload={null} />)).toEqual([
      expect.stringContaining('Drag &amp; drop a file'),
      'Enter message or select sample',
      'Packetize message',
      'Presets',
    ]);
    expect(
      controlNames(
        <YourFile {...common} upload={{ label: 'notes.txt', packets: toCarPlan(12000) }} />,
      ),
    ).toEqual(['Choose another file']);
  });

  it.each([
    'idle',
    'loaded',
    'searching',
    'driving',
    'blocked',
    'delivered',
    'noRoute',
    'error',
  ] as const)('names every playback control in %s', (phase) => {
    const names = controlNames(
      <SendPlayback
        phase={phase}
        paused={false}
        speed={1}
        onSend={noop}
        onPause={noop}
        onReset={noop}
        onSpeed={noop}
      />,
    );
    expect(names).toEqual([
      expect.stringMatching(/Send|Sending|Retry/),
      'Pause',
      '↻ Reset',
      '0.25×',
      '0.5×',
      '1×',
      '2×',
    ]);
    expect(
      controlNames(
        <SendPlayback
          phase={phase}
          paused
          speed={1}
          onSend={noop}
          onPause={noop}
          onReset={noop}
          onSpeed={noop}
        />,
      )[1],
    ).toBe('Resume');
  });

  it('names the Sidebar search expansion control', () => {
    const network = mockNetwork as Network;
    const route: RouteResponse = {
      status: 'routed',
      path: ['csulb'],
      linkPath: [],
      visitOrder: network.nodes
        .slice(0, 8)
        .map((n) => ({ nodeId: n.id, parentId: null, viaLinkId: null, depth: 0 })),
    };
    expect(
      controlNames(
        <RouteCard
          phase="delivered"
          algorithm="bfs"
          network={network}
          route={route}
          visitedCount={8}
          apiError={null}
        />,
      ),
    ).toEqual(['+2 more']);
  });

  it.each(['bfs', 'dijkstra', 'bgp'] as const)('names RoutingControls in %s mode', (algorithm) => {
    const names = controlNames(
      <RoutingControls
        algorithm={algorithm}
        locked={false}
        customized={1}
        onChange={noop}
        onResetBandwidths={noop}
      />,
    );
    expect(names).toEqual([
      'BFS · fewest hops',
      'Dijkstra · lowest cost',
      'BGP · AS policy',
      ...(algorithm === 'bfs' ? [] : ['Reset bandwidths to 1000 Mbps']),
    ]);
  });

  it.each([false, true])(
    'names RoadEditor switches and editing controls, offline=%s',
    (offline) => {
      const props = {
        id: 'csulb--el-segundo',
        label: 'CSULB – El Segundo',
        distanceKm: 20,
        mbps: 1000,
        offline,
        busy: false,
        locked: false,
        onRoute: true,
        previewed: false,
        onEditing: noop,
        onPreview: noop,
        onToggle: noop,
        onApply: noop,
      };
      expect(controlNames(<RoadEditor {...props} weighted={false} editing={false} />)).toEqual([
        'CSULB – El Segundo online',
      ]);
      expect(controlNames(<RoadEditor {...props} weighted editing={false} />)).toEqual([
        'CSULB – El Segundo online',
        'Edit CSULB – El Segundo bandwidth',
      ]);
      expect(controlNames(<RoadEditor {...props} weighted editing />)).toEqual([
        'CSULB – El Segundo online',
        'Edit CSULB – El Segundo bandwidth',
        'Bandwidth (Mbps)',
        'Apply',
        'Cancel',
      ]);
    },
  );
});
