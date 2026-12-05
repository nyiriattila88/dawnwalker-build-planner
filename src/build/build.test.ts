import { describe, expect, it } from 'vitest';
import { createGameCatalog } from '../catalog/game-catalog';
import type { AbilityId } from '../data/abilities';
import type { PerkId } from '../data/perks';
import type { TreeId } from '../data/trees';
import { Build, normalizeBuildName } from './build';

const catalog = createGameCatalog();
const perk = (id: PerkId) => catalog.perk(id);
const ability = (id: AbilityId) => catalog.ability(id);

const withRanks = (...ids: PerkId[]): Build => {
  const build = new Build(catalog);
  for (const id of ids) build.addRank(perk(id));
  return build;
};

// Learns the perks of a tree from the top, rank by rank, until it has spent enough for an ultimate.
const spendForUltimate = (build: Build, tree: TreeId): void => {
  for (let pass = 0; pass < 5 && build.pointsToUltimate(tree) > 0; pass++) {
    for (const each of catalog.tree(tree).perks) {
      if (build.pointsToUltimate(tree) > 0) build.addRank(each);
    }
  }
};

describe('Build perks', () => {
  it('opens a perk only once the perk its line leads down from has a rank', () => {
    const build = new Build(catalog);

    build.addRank(perk('fates-favour'));
    build.addRank(perk('stinging-blade'));
    build.addRank(perk('fates-favour'));

    expect([build.rank(perk('stinging-blade')), build.rank(perk('fates-favour'))]).toEqual([1, 1]);
  });

  it('takes back every perk below when the first rank above them goes', () => {
    const build = withRanks('stinging-blade', 'fates-favour', 'precision', 'precision');

    build.removeRank(perk('stinging-blade'));

    expect(
      ['stinging-blade', 'fates-favour', 'precision'].map((id) => build.rank(perk(id as PerkId))),
    ).toEqual([0, 0, 0]);
  });

  it('stops at the last rank of a perk', () => {
    const build = withRanks('forager', 'forager', 'forager');

    expect(build.rank(perk('forager'))).toBe(2);
    expect(build.canAddRank(perk('forager'))).toBe(false);
  });

  it('adds up the skill points and time a tree costs and says when a cost is an estimate', () => {
    const seen = withRanks(...Array<PerkId>(4).fill('witchcraft-mastery'));
    const guessed = withRanks('stinging-blade', 'fates-favour');

    expect(seen.treeSpending('witchcraft')).toEqual({ skillPoints: 5, time: 4, estimated: false });
    expect(guessed.treeSpending('swordmastery').estimated).toBe(true);
  });

  it('charges nothing for a perk a quest grants', () => {
    const build = withRanks('font-of-life', 'mandrake-ward');

    expect(build.spending()).toEqual({ skillPoints: 0, time: 0, estimated: false });
    expect(build.isEmpty()).toBe(false);
  });
});

describe('Build Ultimate Perks', () => {
  it('opens a Swordmastery ultimate only after 35 points in the tree', () => {
    const build = new Build(catalog);
    const lastStand = catalog.ultimate('last-stand');

    const before = build.canTakeUltimate(lastStand);
    spendForUltimate(build, 'swordmastery');
    build.takeUltimate(lastStand);

    expect(before).toBe(false);
    expect(build.ultimate('swordmastery')?.id).toBe('last-stand');
    expect(build.treeSpending('swordmastery').skillPoints).toBeGreaterThanOrEqual(35 + 4);
  });

  it('counts only the perks of a tree toward the points its ultimates ask for', () => {
    const build = new Build(catalog);
    const swordmastery = catalog.tree('swordmastery');
    for (const ability of swordmastery.abilities) {
      ability.ranks.forEach(() => {
        build.addAbilityRank(ability);
      });
    }
    build.addRank(catalog.perk('stinging-blade'));

    expect(build.pointsToUltimate('swordmastery')).toBe(34);
    expect(build.treeSpending('swordmastery').skillPoints).toBeGreaterThan(1);
  });

  it('keeps one ultimate per tree', () => {
    const build = new Build(catalog);
    spendForUltimate(build, 'swordmastery');
    build.takeUltimate(catalog.ultimate('last-stand'));

    build.takeUltimate(catalog.ultimate('sword-sage'));

    expect(build.ultimate('swordmastery')?.id).toBe('last-stand');
  });

  it('gives up the ultimate when the tree falls below 35 points', () => {
    const build = new Build(catalog);
    spendForUltimate(build, 'swordmastery');
    build.takeUltimate(catalog.ultimate('last-stand'));

    build.removeRank(perk('omniblock'));

    expect(build.ultimate('swordmastery')).toBeNull();
  });

  it('asks no points for a Vampirism ultimate, which Corruption gates instead', () => {
    const build = new Build(catalog);

    build.takeUltimate(catalog.ultimate('renounce-death'));

    expect(build.pointsToUltimate('vampirism')).toBe(0);
    expect(build.ultimate('vampirism')?.id).toBe('renounce-death');
  });
});

describe('Build abilities and the wheel', () => {
  it('starts with the ranks the story grants, free and for keeps', () => {
    const build = new Build(catalog);

    build.removeAbilityRank(ability('dirty-trick'));

    expect(build.abilityRank(ability('dirty-trick'))).toBe(1);
    expect(build.spending().skillPoints).toBe(0);
    expect(build.isEmpty()).toBe(true);
  });

  it('gives a tree one slot, and one more for each rank of its slot perk', () => {
    const build = withRanks('sustained-focus', 'master-fencer', 'master-fencer');

    expect([build.slotCount('swordmastery'), build.slotCount('witchcraft')]).toEqual([3, 1]);
  });

  it('slots a learned ability only, and only within the slots the tree has', () => {
    const build = new Build(catalog);
    build.addAbilityRank(ability('charge'));

    build.slot(ability('broad-swing'), 0);
    build.slot(ability('charge'), 1);
    build.slot(ability('charge'), 0);

    expect([build.slotAt('swordmastery', 0)?.id, build.slotAt('swordmastery', 1)]).toEqual([
      'charge',
      null,
    ]);
  });

  it('counts a learned slotless ability as on the wheel without a slot', () => {
    const build = new Build(catalog);

    build.slot(ability('voracious-bite'), 0);

    expect(build.isSlotted(ability('voracious-bite'))).toBe(true);
    expect(build.slotAt('vampirism', 0)).toBeNull();
  });

  it('takes an ability off the wheel when the slot it sits in is lost', () => {
    const build = withRanks('sustained-focus', 'master-fencer');
    build.addAbilityRank(ability('charge'));
    build.slot(ability('charge'), 1);

    build.removeRank(perk('master-fencer'));

    expect(build.isSlotted(ability('charge'))).toBe(false);
  });

  it('raises the activation charges with Sustained Focus', () => {
    const charges = [0, 1, 2, 3, 4].map((rank) =>
      withRanks(...Array<PerkId>(rank).fill('sustained-focus')).activationCharges(),
    );

    expect(charges).toEqual([1, 2, 2, 3, 4]);
  });
});

describe('Build quickslots', () => {
  const armed = (): Build => {
    const build = withRanks('unnatural-resilience', 'forbidden-sigils');
    build.slot(ability('burning-blood'), 0);
    build.addAbilityRank(ability('cycle-of-ruin'));
    build.slot(ability('cycle-of-ruin'), 1);
    build.slot(ability('dirty-trick'), 0);
    return build;
  };

  it('offers the day set the active abilities of Swordmastery and Witchcraft on the wheel', () => {
    const build = armed();

    expect(build.quickslotChoices('day').map((choice) => choice.id)).toEqual([
      'burning-blood',
      'dirty-trick',
    ]);
    expect(build.quickslotChoices('night').map((choice) => choice.id)).toEqual(['dirty-trick']);
  });

  it('moves an ability that is set on a second quickslot of the same set', () => {
    const build = armed();
    build.setQuickslot('day', 0, ability('burning-blood'));

    build.setQuickslot('day', 2, ability('burning-blood'));

    expect([build.quickslotAt('day', 0), build.quickslotAt('day', 2)?.id]).toEqual([
      null,
      'burning-blood',
    ]);
  });

  it('clears a quickslot whose ability leaves the wheel', () => {
    const build = armed();
    build.setQuickslot('night', 1, ability('dirty-trick'));

    build.unslot('swordmastery', 0);

    expect(build.quickslotAt('night', 1)).toBeNull();
  });

  it('copies a build so that changing the copy leaves the original alone', () => {
    const original = armed();

    const copy = original.clone();
    copy.unslot('witchcraft', 0);

    expect(original.slotAt('witchcraft', 0)?.id).toBe('burning-blood');
  });
});

describe('Build name', () => {
  it('starts without a name, and an empty build stays empty only without one', () => {
    const build = new Build(catalog);
    const before = [build.name(), build.isEmpty()];

    build.rename('Night Hunter');

    expect(before).toEqual(['', true]);
    expect([build.name(), build.isEmpty()]).toEqual(['Night Hunter', false]);
  });

  it('trims the name, drops control characters and runs whitespace together', () => {
    const build = new Build(catalog);

    build.rename('  Blood\t\tand\u0000 \n steel  ');

    expect(build.name()).toBe('Blood and steel');
  });

  it('caps the name at 60 code points without splitting one', () => {
    const build = new Build(catalog);

    build.rename(`${'a'.repeat(59)}\u{1F987}\u{1F987}`);

    expect(Array.from(build.name())).toHaveLength(60);
    expect(build.name().endsWith('\u{1F987}')).toBe(true);
  });

  it('writes a name in NFC', () => {
    const build = new Build(catalog);

    build.rename('Cafe\u0301');

    expect(build.name()).toBe('Caf\u00E9');
  });

  it('gives the same name when a name is normalized twice', () => {
    const tricky = [
      'e\u0301\u0302 combining marks',
      '\u1100\u1161\u11A8 \uD55C\uAE00 Hangul',
      '\u{1F469}\u200D\u{1F4BB} ZWJ emoji',
      ' \t\u00A0mixed\u2028\u2029 \r\n whitespace\u3000 ',
      'a \u0000 b \u007F c',
      'e\u0000\u0301 control character between a letter and its mark',
      `${'x'.repeat(59)} \u{1F987}\u{1F987}`,
      `${'y'.repeat(59)}e\u0301\u0302`,
      '\u{1F987}'.repeat(61),
    ];

    const once = tricky.map(normalizeBuildName);

    expect(once.map(normalizeBuildName)).toEqual(once);
    expect(once.every((name) => Array.from(name).length <= 60)).toBe(true);
  });

  it('treats a name of only whitespace as no name', () => {
    const build = new Build(catalog);
    build.rename('Coen');

    build.rename(' \t ');

    expect(build.name()).toBe('');
  });

  it('gives a clone its own name', () => {
    const build = new Build(catalog);
    build.rename('Day');

    const clone = build.clone();
    clone.rename('Night');

    expect([build.name(), clone.name()]).toEqual(['Day', 'Night']);
  });
});
