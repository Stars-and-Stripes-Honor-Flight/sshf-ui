/**
 * @jest-environment node
 */
import DurationShardSequencer from '../duration-shard-sequencer';

function fakeTest(path, duration) {
  return {
    path,
    duration,
    context: {
      hasteFS: {
        getSize: () => duration,
      },
    },
  };
}

describe('DurationShardSequencer', () => {
  test('spreads the slowest files across shards instead of hashing them together', () => {
    const sequencer = new DurationShardSequencer();
    sequencer.time = (test) => test.duration;

    const tests = [
      fakeTest('/repo/slow-a.test.js', 100),
      fakeTest('/repo/slow-b.test.js', 90),
      fakeTest('/repo/slow-c.test.js', 80),
      fakeTest('/repo/fast-a.test.js', 10),
      fakeTest('/repo/fast-b.test.js', 10),
      fakeTest('/repo/fast-c.test.js', 10),
    ];

    const shards = [1, 2, 3].map((shardIndex) =>
      sequencer.shard(tests, { shardIndex, shardCount: 3 }).map((test) => test.path)
    );

    expect(shards.flat().sort()).toEqual(tests.map((test) => test.path).sort());
    expect(new Set(shards.flat()).size).toBe(tests.length);

    const totals = shards.map((paths) =>
      paths.reduce((sum, path) => sum + tests.find((test) => test.path === path).duration, 0)
    );
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThanOrEqual(20);
  });
});
