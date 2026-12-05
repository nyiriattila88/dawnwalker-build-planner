import type { Ability, Catalog } from '../catalog/catalog';
import {
  Build,
  NAME_LENGTH,
  normalizeBuildName,
  QUICKSLOT_TREES,
  type BuildView,
  type QuickslotSet,
} from './build';

export type BuildCodec = {
  readonly encode: (build: BuildView) => string;
  // The build a code stands for, or null when the text is not exactly one build's code.
  readonly decode: (code: string) => Build | null;
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BASE = BigInt(ALPHABET.length);
// Starts every code written since 1.0.2. The alphabet lacks it, so no 1.0 code can carry it. A named
// build adds a second mark and its name after the number, so the number reads the same either way.
const MARK = '.';
// Far longer than any build's number, so pasted junk is turned away before any arithmetic.
const LONGEST = 120;
// The base64url of the longest name: four UTF-8 bytes for every code point at most.
const LONGEST_NAME = Math.ceil((NAME_LENGTH * 4 * 8) / 6);

// 1.0 took Mercurial Fervour's first rank as granted, so its digit counted the ranks bought on top.
// Its codes carry no mark and are read with the ranks they bought.
const GRANTED_IN_1_0: Readonly<Partial<Record<string, number>>> = { 'mercurial-fervour': 1 };

// One digit of the build: its radix, how to read it from a build and how to write it into one.
type Field = {
  readonly radix: number;
  readonly read: (build: BuildView) => number;
  readonly write: (build: Build, digit: number) => void;
  // A rule that changed may refuse this digit to a build that holds everything else, so a code written
  // before the change is read without it.
  readonly droppable: boolean;
};

const repeat = (times: number, action: () => void): void => {
  for (let index = 0; index < times; index++) action();
};

// The fields in the order a code walks them. Ranks come before the ultimates, whose requirement
// counts them, and the wheel before the quickslots, which only take what is on the wheel. An
// ability's digit counts the ranks bought, up to what its layout's granted rank left to buy.
function fields(catalog: Catalog, granted: (ability: Ability) => number): readonly Field[] {
  const perks = catalog.perks.map((perk): Field => ({
    droppable: false,
    radix: perk.ranks.length + 1,
    read: (build) => build.rank(perk),
    write: (build, digit) => {
      repeat(digit, () => {
        build.addRank(perk);
      });
    },
  }));
  const abilities = catalog.abilities.map((ability): Field => ({
    droppable: false,
    radix: ability.ranks.length - granted(ability) + 1,
    read: (build) => build.abilityRank(ability) - ability.granted,
    write: (build, digit) => {
      repeat(digit, () => {
        build.addAbilityRank(ability);
      });
    },
  }));
  // Abilities counted toward the 35 points before 1.2, so a code of then may hold an ultimate its
  // perks alone do not open.
  const ultimates = catalog.trees.map((tree): Field => ({
    droppable: true,
    radix: tree.ultimates.length + 1,
    read: (build) => {
      const taken = build.ultimate(tree.id);
      return taken === null ? 0 : tree.ultimates.indexOf(taken) + 1;
    },
    write: (build, digit) => {
      const ultimate = tree.ultimates[digit - 1];
      if (ultimate !== undefined) build.takeUltimate(ultimate);
    },
  }));
  const most =
    catalog.wheel.baseSlots + Math.max(...catalog.trees.map((tree) => tree.slotPerk.ranks.length));
  const slots = catalog.trees.flatMap((tree) => {
    const slottable = tree.abilities.filter((ability) => ability.kind !== 'slotless');
    return Array.from({ length: most }, (_, index): Field => ({
      droppable: false,
      radix: slottable.length + 1,
      read: (build) => {
        const held = build.slotAt(tree.id, index);
        return held === null ? 0 : slottable.indexOf(held) + 1;
      },
      write: (build, digit) => {
        const ability = slottable[digit - 1];
        if (ability !== undefined) build.slot(ability, index);
      },
    }));
  });
  const quickslots = (['day', 'night'] as const satisfies readonly QuickslotSet[]).flatMap(
    (set) => {
      const actives = catalog.abilities.filter(
        (a) => a.kind === 'active' && QUICKSLOT_TREES[set].includes(a.tree),
      );
      return Array.from({ length: catalog.wheel.quickslots }, (_, index): Field => ({
        droppable: false,
        radix: actives.length + 1,
        read: (build) => {
          const held = build.quickslotAt(set, index);
          return held === null ? 0 : actives.indexOf(held) + 1;
        },
        write: (build, digit) => {
          const ability = actives[digit - 1];
          if (ability !== undefined) build.setQuickslot(set, index, ability);
        },
      }));
    },
  );
  return [...perks, ...abilities, ...ultimates, ...slots, ...quickslots];
}

const toText = (value: bigint): string => {
  let text = '';
  let rest = value;
  do {
    text = (ALPHABET[Number(rest % BASE)] ?? '') + text;
    rest /= BASE;
  } while (rest > 0n);
  return text;
};

const fromText = (text: string): bigint | null => {
  let value = 0n;
  for (const char of text) {
    const digit = ALPHABET.indexOf(char);
    if (digit < 0) return null;
    value = value * BASE + BigInt(digit);
  }
  return value;
};

// A name's UTF-8 bytes in base64url without padding.
const nameToText = (name: string): string => {
  let text = '';
  let bits = 0;
  let pending = 0;
  for (const byte of new TextEncoder().encode(name)) {
    pending = (pending << 8) | byte;
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      text += ALPHABET[(pending >> bits) & 63] ?? '';
    }
    pending &= (1 << bits) - 1;
  }
  return bits > 0 ? text + (ALPHABET[(pending << (6 - bits)) & 63] ?? '') : text;
};

// The name a segment spells, or null unless it is a name in its one spelling written the one way.
const nameFromText = (text: string): string | null => {
  if (text === '' || text.length > LONGEST_NAME) return null;
  const bytes: number[] = [];
  let bits = 0;
  let pending = 0;
  for (const char of text) {
    const digit = ALPHABET.indexOf(char);
    if (digit < 0) return null;
    pending = (pending << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((pending >> bits) & 255);
      pending &= (1 << bits) - 1;
    }
  }
  let name: string;
  try {
    name = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return null;
  }
  return name !== '' && normalizeBuildName(name) === name && nameToText(name) === text
    ? name
    : null;
};

const write = (walk: readonly Field[], build: BuildView): string => {
  let value = 0n;
  let weight = 1n;
  for (const field of walk) {
    value += BigInt(field.read(build)) * weight;
    weight *= BigInt(field.radix);
  }
  return toText(value);
};

// Writes a build as a mark and one mixed-radix number in base64url, and a named build adds a second
// mark and the name's UTF-8 in base64url. A build has exactly one code and a code exactly one build:
// decoding rebuilds through the commands of Build and accepts only a code in its one spelling whose
// every digit the result holds, a droppable one or nothing.
export function createBuildCodec(catalog: Catalog): BuildCodec {
  const current = fields(catalog, (ability) => ability.granted);
  const before = fields(catalog, (ability) => GRANTED_IN_1_0[ability.id] ?? ability.granted);

  const encode = (build: BuildView): string => {
    const name = build.name();
    return MARK + write(current, build) + (name === '' ? '' : MARK + nameToText(name));
  };

  const decode = (code: string): Build | null => {
    const marked = code.startsWith(MARK);
    // Only a marked code has a name, after a second mark. A third mark is refused.
    const [text = '', nameText, ...more] = marked ? code.slice(MARK.length).split(MARK) : [code];
    if (text === '' || text.length > LONGEST || more.length > 0) return null;
    const name = nameText === undefined ? '' : nameFromText(nameText);
    if (name === null) return null;
    const walk = marked ? current : before;
    const value = fromText(text);
    if (value === null || toText(value) !== text) return null;
    let rest = value;
    const build = new Build(catalog);
    build.rename(name);
    const digits: { readonly field: Field; readonly digit: number }[] = [];
    for (const field of walk) {
      const radix = BigInt(field.radix);
      const digit = Number(rest % radix);
      field.write(build, digit);
      digits.push({ field, digit });
      rest /= radix;
    }
    if (rest !== 0n) return null;
    const held = digits.every(({ field, digit }) => {
      const now = field.read(build);
      return now === digit || (field.droppable && now === 0);
    });
    return held ? build : null;
  };

  return { encode, decode };
}
