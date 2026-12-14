// Survival needs (core rulebook p.191).
/** [key, name, icon, steps from best to worst, how it changes over time] */
export const NEEDS: any[] = [
  [
    'h',
    'Hunger',
    'hunger',
    ['Full', 'Sated', 'Peckish', 'Hungry', 'Starving'],
    'Full → sated after 1 hour, sated → peckish after 4, peckish → hungry after 8, hungry → starving after 16 (+1 Fatigue). Each day starving: +1 Fatigue.',
  ],
  [
    't',
    'Thirst',
    'thirst',
    ['Quenched', 'Hydrated', 'Thirsty', 'Dehydrated'],
    'Quenched → hydrated after 1 hour, hydrated → thirsty after 2, thirsty → dehydrated after 4 (+1 Fatigue). Every 8 hours dehydrated: +1 Fatigue.',
  ],
  [
    's',
    'Sleep',
    'sleep',
    ['Rested', 'Tired', 'Weary', 'Exhausted'],
    'Rested → tired after 8 hours, tired → weary after 8 (+1 Fatigue), weary → exhausted after 8 (+1 Fatigue). Every 4 hours exhausted: +1 Fatigue.',
  ],
];
