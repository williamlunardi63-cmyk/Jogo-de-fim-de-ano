import { MissionLocation, Role } from '../types/game';

export const HERO_IMAGE = '/src/assets/images/hero_mystery_virada_1798695254032.jpg';

export const ROLE_META: Record<
  Role,
  {
    label: string;
    shortObjective: string;
    detailedObjective: string;
    accentText: string;
    accentBorder: string;
    accentBg: string;
    image: string;
    missionHeading: string;
  }
> = {
  impostor: {
    label: 'Impostor',
    shortObjective: 'Elimine os outros sem ser descoberto.',
    detailedObjective:
      'Finja andar pelos locais da casa. Quando estiver sozinho com alguém, elimine-o discretamente. A vítima deve ir ao celular e marcar "Estou Morto".',
    accentText: 'text-[#FB7185]',
    accentBorder: 'border-[#E11D48]/50',
    accentBg: 'bg-[#E11D48]/12',
    image: '/src/assets/images/role_impostor_1798695254177.jpg',
    missionHeading: 'Suas missões',
  },
  sheriff: {
    label: 'Xerife',
    shortObjective: 'Descubra e elimine o Impostor.',
    detailedObjective:
      'Você protege o grupo! Observe comportamentos suspeitos nos locais das missões e use seu palpite com cuidado para eliminar apenas o Impostor.',
    accentText: 'text-[#FBBF24]',
    accentBorder: 'border-[#F59E0B]/50',
    accentBg: 'bg-[#F59E0B]/12',
    image: '/src/assets/images/role_sheriff_1798695254867.jpg',
    missionHeading: 'Suas missões na casa',
  },
  innocent: {
    label: 'Inocente',
    shortObjective: 'Cumpra suas missões e sobreviva.',
    detailedObjective:
      'Visite cada local da sua lista e fique atento a quem age de forma estranha. Se o Xerife for eliminado, um inocente pode pegar a arma dele.',
    accentText: 'text-[#34D399]',
    accentBorder: 'border-[#10B981]/50',
    accentBg: 'bg-[#10B981]/12',
    image: '/src/assets/images/role_innocent_1798695255545.jpg',
    missionHeading: 'Suas missões na casa',
  },
};

export const DEFAULT_MISSIONS: MissionLocation[] = [
  {
    id: 'pia',
    title: 'Perto da pia',
    description: 'Você tem uma missão perto da pia da cozinha ou área de serviço.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'eletrica',
    title: 'Área elétrica',
    description: 'Você tem uma missão no lugar que o grupo considerar a elétrica.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'arvore',
    title: 'Perto de uma árvore',
    description: 'Você tem uma missão perto de qualquer árvore ou planta grande.',
    category: 'externo',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'banheiro',
    title: 'No banheiro',
    description: 'Você tem uma missão perto da porta ou dentro do banheiro.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'pedras',
    title: 'Perto de pedras',
    description: 'Você tem uma missão perto de pedras, jardim ou muro de pedra.',
    category: 'externo',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'isolado',
    title: 'Quarto mais isolado',
    description: 'Você tem uma missão no quarto ou canto mais isolado da casa.',
    category: 'isolado',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'geladeira',
    title: 'Perto da geladeira',
    description: 'Você tem uma missão ao lado da geladeira ou freezer das bebidas.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'portao',
    title: 'Perto do portão',
    description: 'Você tem uma missão próxima ao portão ou entrada principal.',
    category: 'externo',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'sofa',
    title: 'Perto do sofá',
    description: 'Você tem uma missão na sala, próximo ao sofá ou poltrona.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'janela',
    title: 'Perto de uma janela',
    description: 'Você tem uma missão perto de uma janela com vista para fora.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'varanda',
    title: 'Varanda ou garagem',
    description: 'Você tem uma missão na varanda, garagem ou fundo do quintal.',
    category: 'externo',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'mesa',
    title: 'Mesa da ceia',
    description: 'Você tem uma missão perto da mesa principal de comidas ou bebidas.',
    category: 'casa',
    enabled: true,
    isDefault: true,
  },
];

export const CATEGORY_LABELS: Record<MissionLocation['category'], string> = {
  casa: 'Dentro de casa',
  externo: 'Área externa',
  isolado: 'Local isolado',
};
