import { nombreNatural } from './nombre-natural';

describe('nombreNatural', () => {
  const casos: [string, string][] = [
    ['Murcia, Región de', 'Región de Murcia'],
    ['Coruña, A', 'A Coruña'],
    ['Palmas de Gran Canaria, Las', 'Las Palmas de Gran Canaria'],
    ['Balears, Illes', 'Illes Balears'],
    ["Alfàs del Pi, l'", "l'Alfàs del Pi"],
    ['València', 'València'],
    ['Valencia/València', 'Valencia/València'],
    ['Vila Joiosa, la/Villajoyosa', 'la Vila Joiosa/Villajoyosa'],
    ["Orxa, l'/Lorcha", "l'Orxa/Lorcha"],
    ['Saus, Camallera i Llampaies', 'Saus, Camallera i Llampaies'],
  ];

  for (const [ine, natural] of casos) {
    it(`«${ine}» pasa a «${natural}»`, () => {
      expect(nombreNatural(ine)).toBe(natural);
    });
  }
});
