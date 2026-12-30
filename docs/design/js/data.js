/* Made-up people and times. Everything on screen is worked out from this. */
(() => {
  const NINE_THIRTY = { start: 570, end: 1110 };
  const EIGHT = { start: 480, end: 1020 };
  const NIGHT = { start: 1320, end: 1800 };
  const TODAY = "2026-06-17";

  /* late: day of the month and late minutes. today: how the person's row looks on Wednesday 17 June. */
  const PEOPLE = [
    {
      name: "Nila Varma",
      may: { 5: 40, 14: 50, 20: 30, 27: 25 },
      june: { 2: 4, 4: 2, 8: 9, 10: 7, 12: 25, 17: 11 },
      leave: { "05-26": "full", "06-09": "full" },
      noOut: ["06-16"],
      edited: { "06-10": "2026-06-11", "06-12": "2026-06-13" },
    },
    {
      name: "Owen Hart",
      may: { 7: 12, 19: 21 },
      june: { 2: 40, 5: 50, 11: 30, 16: 25 },
      leave: { "06-09": "full" },
      edited: { "06-11": "2026-06-12" },
    },
    { name: "Tara Quill", may: { 8: 6 }, june: { 3: 12, 17: 6 }, leave: { "05-22": "full" } },
    { name: "Milo Brandt", may: { 6: 14, 13: 28, 21: 35 }, june: { 1: 18, 9: 22, 12: 31, 17: 19 } },
    { name: "Asha Penrose", may: { 12: 9 }, june: {}, leave: { "06-16": "full", "06-17": "full" } },
    { name: "Joss Linden", may: {}, june: { 4: 8 }, today: "not in" },
    { name: "Ravi Solano", shift: NIGHT, may: { 18: 10 }, june: { 5: 3, 10: 14 }, today: "not in" },
    {
      name: "Elin Marsh",
      shift: EIGHT,
      may: { 14: 33, 20: 17 },
      june: { 2: 55, 3: 20, 10: 48, 17: 5 },
    },
    { name: "Theo Vance", may: { 26: 11 }, june: { 11: 6 }, leave: { "06-04": "first" } },
    { name: "Priya Lowell", may: { 15: 7 }, june: { 8: 16, 16: 9 }, noOut: ["06-11"] },
    { name: "Callum Reyes", may: { 21: 4 }, june: {}, leave: { "06-17": "full" } },
    {
      name: "Ines Falk",
      may: { 19: 23 },
      june: { 1: 27, 12: 33 },
      today: "not in",
      disabled: true,
    },
  ];

  function makePerson(source, index, today = TODAY) {
    const { rules } = OT;
    const shift = source.shift ?? NINE_THIRTY;
    const week = Object.fromEntries(
      ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((day) => [
        day,
        day[0] === "s" ? null : { ...shift },
      ]),
    );
    const person = {
      id: source.name.toLowerCase().replace(" ", "-"),
      name: source.name,
      username: source.name.toLowerCase().replace(" ", "."),
      joined: "2026-05-01",
      active: !source.disabled,
      limits: [{ from: "2026-05", minutes: 120 }],
      shifts: [{ from: "2026-05-01", week }],
      special: { "2026-06-15": { holiday: "Mid-year holiday" } },
      entries: {},
    };
    for (const iso of rules.daysBetween("2026-05-01", today)) {
      const key = iso.slice(5);
      const day = Number(iso.slice(8));
      const leave = source.leave?.[key];
      if (leave === "full") person.entries[iso] = { leave };
      if (leave === "full" || !rules.shiftOf(person, iso)) continue;
      if (iso === today && source.today === "not in") continue;
      const late = source[iso.startsWith("2026-05") ? "may" : "june"][day];
      const due = rules.expected(shift, leave).start;
      const entry = { in: late ? due + late : due - 1 - ((day * 7 + index * 5) % 13) };
      if (leave) entry.leave = leave;
      if (iso < today && !source.noOut?.includes(key))
        entry.out = shift.end + ((day * 3 + index) % 15);
      if (source.edited?.[key]) entry.edited = source.edited[key];
      person.entries[iso] = entry;
    }
    return person;
  }

  /* Three moments for the user app, chosen in the preview bar. */
  const SAMPLE_DAYS = {
    before: { label: "Before punch-in", today: TODAY, now: 581 },
    after: { label: "Punched in", today: TODAY, now: 581 },
    over: { label: "Limit crossed", today: "2026-06-24", now: 595 },
  };

  function userState(sample) {
    const { today, now } = SAMPLE_DAYS[sample];
    const source = structuredClone(PEOPLE[0]);
    if (sample === "over") {
      source.june = { 2: 40, 8: 30, 12: 50, 24: 25 };
      source.noOut = [];
      source.edited = {};
    }
    const me = makePerson(source, 0, today);
    if (sample === "before") delete me.entries[today];
    return { sample, me, clock: { today, now } };
  }

  OT.SAMPLE_DAYS = SAMPLE_DAYS;
  OT.user = userState("before");
  OT.setSampleDay = (sample) => Object.assign(OT.user, userState(sample));
  OT.admin = {
    clock: { today: TODAY, now: 680 },
    inviteCode: "SAMPLE-CODE",
    people: PEOPLE.map((source, index) => makePerson(source, index)),
  };
})();
