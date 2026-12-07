export interface Scientist {
  id: string;
  name: string;
  years: string;
  image: string;
  quote: string;
  summary: string;
  bio: string;
  contributions: string[];
}

export const SCIENTISTS: Scientist[] = [
  {
    id: 'einstein',
    name: 'Albert Einstein',
    years: '1879 – 1955',
    image: '/assets/images/fisicos/einstein.jpg',
    quote: '“A mente que se abre a uma nova ideia jamais voltará ao seu tamanho original.”',
    summary: 'Teoria da Relatividade e o efeito fotoelétrico.',
    bio: 'Físico teórico alemão, amplamente reconhecido como um dos cientistas mais influentes de todos os tempos. Formulou a Teoria da Relatividade Especial e Geral — revolucionando nossa compreensão sobre gravidade, espaço e tempo — e a célebre relação E = mc². Recebeu o Prêmio Nobel de Física em 1921 pela explicação do efeito fotoelétrico.',
    contributions: ['Relatividade Restrita e Geral', 'Efeito Fotoelétrico (Nobel 1921)', 'Equivalência massa-energia (E = mc²)'],
  },
  {
    id: 'newton',
    name: 'Isaac Newton',
    years: '1643 – 1727',
    image: '/assets/images/fisicos/newton.png',
    quote: '“Se vi mais longe, foi por estar sobre os ombros de gigantes.”',
    summary: 'Leis do movimento, gravitação universal e cálculo.',
    bio: 'Matemático, físico e astrônomo inglês, figura central da Revolução Científica. Em sua obra “Principia Mathematica”, formulou as três leis do movimento e a lei da gravitação universal. Também realizou descobertas fundamentais em óptica e desenvolveu o cálculo diferencial e integral.',
    contributions: ['Leis de Newton (Mecânica Clássica)', 'Gravitação Universal', 'Cálculo Diferencial e Integral'],
  },
  {
    id: 'galileu',
    name: 'Galileu Galilei',
    years: '1564 – 1642',
    image: '/assets/images/fisicos/galileu.jpg',
    quote: '“Eppur si muove.” (E, no entanto, se move.)',
    summary: 'Pai da ciência moderna e da mecânica observacional.',
    bio: 'Frequentemente chamado de “pai da ciência moderna”, Galileu combinou experimentação rigorosa com formulação matemática. Aperfeiçoou o telescópio, observou as luas de Júpiter, as fases de Vênus e manchas solares, defendendo o heliocentrismo e inaugurando o método científico experimental.',
    contributions: ['Método Científico Experimental', 'Cinemática e Queda dos Corpos', 'Astronomia Telescópica'],
  },
  {
    id: 'hawking',
    name: 'Stephen Hawking',
    years: '1942 – 2018',
    image: '/assets/images/fisicos/hawking.jpg',
    quote: '“O grande inimigo do conhecimento não é a ignorância, é a ilusão de ter conhecimento.”',
    summary: 'Cosmologia teórica e radiação de buracos negros.',
    bio: 'Físico teórico e cosmólogo britânico reconhecido mundialmente pelos avanços no estudo de buracos negros e da origem do universo. Previu teoricamente a emissão térmica conhecida como Radiação Hawking e popularizou a física moderna com o best-seller “Uma Breve História do Tempo”.',
    contributions: ['Radiação Hawking', 'Singularidades Espaço-Temporais', 'Divulgação Científica Mundial'],
  },
];
