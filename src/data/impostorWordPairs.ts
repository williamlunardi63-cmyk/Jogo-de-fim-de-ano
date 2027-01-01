export type WordCategory = 'todas' | 'comida' | 'lugares' | 'animais' | 'jogos' | 'cotidiano';

export interface ImpostorWordPair {
  groupWord: string;
  impostorWord: string;
  category: Exclude<WordCategory, 'todas'>;
}

export const WORD_CATEGORY_LABELS: Record<WordCategory, string> = {
  todas: 'Todas',
  comida: 'Comida',
  lugares: 'Lugares',
  animais: 'Animais',
  jogos: 'Jogos & Diversão',
  cotidiano: 'Dia a Dia',
};

export const IMPOSTOR_WORD_PAIRS: ImpostorWordPair[] = [
  // Comida
  { groupWord: 'Pizza', impostorWord: 'Lasanha', category: 'comida' },
  { groupWord: 'Hambúrguer', impostorWord: 'Cachorro-quente', category: 'comida' },
  { groupWord: 'Sorvete', impostorWord: 'Picolé', category: 'comida' },
  { groupWord: 'Café', impostorWord: 'Chá', category: 'comida' },
  { groupWord: 'Chocolate', impostorWord: 'Brigadeiro', category: 'comida' },
  { groupWord: 'Arroz', impostorWord: 'Macarrão', category: 'comida' },
  { groupWord: 'Banana', impostorWord: 'Manga', category: 'comida' },
  { groupWord: 'Bolo', impostorWord: 'Cupcake', category: 'comida' },
  { groupWord: 'Pipoca', impostorWord: 'Salgadinho', category: 'comida' },
  { groupWord: 'Suco', impostorWord: 'Refrigerante', category: 'comida' },

  // Lugares
  { groupWord: 'Praia', impostorWord: 'Piscina', category: 'lugares' },
  { groupWord: 'Cinema', impostorWord: 'Teatro', category: 'lugares' },
  { groupWord: 'Escola', impostorWord: 'Faculdade', category: 'lugares' },
  { groupWord: 'Hospital', impostorWord: 'Farmácia', category: 'lugares' },
  { groupWord: 'Aeroporto', impostorWord: 'Rodoviária', category: 'lugares' },
  { groupWord: 'Shopping', impostorWord: 'Supermercado', category: 'lugares' },
  { groupWord: 'Cozinha', impostorWord: 'Churrasqueira', category: 'lugares' },
  { groupWord: 'Padaria', impostorWord: 'Cafeteria', category: 'lugares' },
  { groupWord: 'Montanha', impostorWord: 'Vulcão', category: 'lugares' },
  { groupWord: 'Deserto', impostorWord: 'Savana', category: 'lugares' },

  // Animais
  { groupWord: 'Cachorro', impostorWord: 'Lobo', category: 'animais' },
  { groupWord: 'Gato', impostorWord: 'Onça', category: 'animais' },
  { groupWord: 'Leão', impostorWord: 'Tigre', category: 'animais' },
  { groupWord: 'Pinguim', impostorWord: 'Pato', category: 'animais' },
  { groupWord: 'Abelha', impostorWord: 'Vespa', category: 'animais' },
  { groupWord: 'Tubarão', impostorWord: 'Golfinho', category: 'animais' },
  { groupWord: 'Borboleta', impostorWord: 'Libélula', category: 'animais' },
  { groupWord: 'Cavalo', impostorWord: 'Zebra', category: 'animais' },
  { groupWord: 'Coruja', impostorWord: 'Águia', category: 'animais' },
  { groupWord: 'Jacaré', impostorWord: 'Cobra', category: 'animais' },

  // Jogos & Diversão
  { groupWord: 'Minecraft', impostorWord: 'Roblox', category: 'jogos' },
  { groupWord: 'Futebol', impostorWord: 'Vôlei', category: 'jogos' },
  { groupWord: 'Xadrez', impostorWord: 'Damas', category: 'jogos' },
  { groupWord: 'Violão', impostorWord: 'Guitarra', category: 'jogos' },
  { groupWord: 'Natal', impostorWord: 'Ano Novo', category: 'jogos' },
  { groupWord: 'Free Fire', impostorWord: 'Fortnite', category: 'jogos' },
  { groupWord: 'YouTube', impostorWord: 'TikTok', category: 'jogos' },
  { groupWord: 'Bicicleta', impostorWord: 'Patinete', category: 'jogos' },
  { groupWord: 'Vampiro', impostorWord: 'Lobisomem', category: 'jogos' },

  // Dia a Dia
  { groupWord: 'Sofá', impostorWord: 'Poltrona', category: 'cotidiano' },
  { groupWord: 'Garfo', impostorWord: 'Colher', category: 'cotidiano' },
  { groupWord: 'Celular', impostorWord: 'Tablet', category: 'cotidiano' },
  { groupWord: 'Tênis', impostorWord: 'Chinelo', category: 'cotidiano' },
  { groupWord: 'Travesseiro', impostorWord: 'Almofada', category: 'cotidiano' },
  { groupWord: 'Carro', impostorWord: 'Moto', category: 'cotidiano' },
  { groupWord: 'Avião', impostorWord: 'Helicóptero', category: 'cotidiano' },
  { groupWord: 'Sol', impostorWord: 'Lua', category: 'cotidiano' },
  { groupWord: 'Caderno', impostorWord: 'Livro', category: 'cotidiano' },
  { groupWord: 'Chave', impostorWord: 'Cadeado', category: 'cotidiano' },
];
