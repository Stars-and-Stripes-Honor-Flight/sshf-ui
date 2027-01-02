import Sequencer from '@jest/test-sequencer';

/**
 * Assign test files to shards by recorded duration (or file size when cold)
 * so one shard does not inherit most of the slow suites.
 */
export default class DurationShardSequencer extends Sequencer {
  shard(tests, { shardIndex, shardCount }) {
    const weighted = tests
      .map((test) => ({
        test,
        weight: this.time(test) ?? test.context.hasteFS.getSize(test.path) ?? 1,
      }))
      .sort((a, b) => b.weight - a.weight || a.test.path.localeCompare(b.test.path));

    const buckets = Array.from({ length: shardCount }, () => ({ total: 0, tests: [] }));
    for (const item of weighted) {
      let best = 0;
      for (let i = 1; i < buckets.length; i += 1) {
        if (buckets[i].total < buckets[best].total) {
          best = i;
        }
      }
      buckets[best].total += item.weight;
      buckets[best].tests.push(item.test);
    }

    return buckets[shardIndex - 1].tests;
  }
}
