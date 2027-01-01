import { useState } from 'react';
import { BellRing, Skull, Vote, Sparkles } from 'lucide-react';
import { ROLE_META } from '../data/defaultMissions';
import { GameId } from '../types/game';
import { DragScrollBar } from './DragScrollBar';

export function RulesTab() {
  const [selected, setSelected] = useState<GameId>('murder');
  const roles = ['impostor', 'sheriff', 'innocent'] as const;

  const tabs: Array<{ id: GameId; label: string }> = [
    { id: 'murder', label: 'Murder' },
    { id: 'hideandseek', label: 'Esconde' },
    { id: 'impostorword', label: 'Palavra' },
    { id: 'parkour', label: 'Parkour' },
    { id: 'bridge', label: 'Ponte' },
    { id: 'chess', label: 'Xadrez' },
    { id: 'rps', label: 'PPT' },
    { id: 'lava', label: 'Lava' },
    { id: 'whatisit', label: 'O que é?' },
    { id: 'simon', label: 'Sons' },
    { id: 'rpg', label: 'RPG' },
    { id: 'colors', label: 'Cores' },
    { id: 'velha', label: 'Velha' },
    { id: 'shapes', label: 'Formas' },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-8">
      <section>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
          Como jogar
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Regras rápidas de todos os 14 mini-jogos da virada.
        </p>

        <DragScrollBar
          ariaLabel="Regras dos jogos"
          className="mt-4 rounded-2xl border border-white/8 bg-[#101622] p-1.5"
          innerClassName="flex gap-1.5"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelected(t.id)}
              className={`min-h-[42px] shrink-0 flex-1 rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selected === t.id
                  ? 'bg-[#F59E0B] text-[#070A11]'
                  : 'text-[#94A3B8] hover:text-[#F4F6FA]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </DragScrollBar>
      </section>

      {selected === 'murder' && (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {roles.map((roleKey) => {
              const meta = ROLE_META[roleKey];
              return (
                <div
                  key={roleKey}
                  className={`rounded-3xl border ${meta.accentBorder} bg-[#131A27] p-5`}
                >
                  <img
                    src={meta.image}
                    alt={meta.label}
                    referrerPolicy="no-referrer"
                    className="h-20 w-20 rounded-2xl border border-white/10 object-cover"
                  />
                  <h2 className={`mt-4 text-xl font-extrabold ${meta.accentText}`}>
                    {meta.label}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-[#F4F6FA]">
                    {meta.shortObjective}
                  </p>
                  <p className="mt-2 text-xs text-[#CBD5E1] leading-relaxed">
                    {meta.detailedObjective}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="rounded-3xl border border-white/10 bg-[#131A27] p-5 sm:p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#F4F6FA]">Fluxo da partida</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D48]/15 text-[#FB7185]">
                  <Skull className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#F4F6FA]">1. Quem morrer</h3>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Vá até o celular, toque em <strong>Estou Morto</strong>, escolha seu nome e volte para o lugar onde caiu. Fique quieto sem dar dicas.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#FBBF24]">
                  <BellRing className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#F4F6FA]">2. Botão gigante</h3>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Ao encontrar um corpo ou desconfiar de alguém, aperte o botão vermelho no centro. A sirene toca bem alto para chamar todo mundo.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#34D399]">
                  <Vote className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#F4F6FA]">3. Votação</h3>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Discutam antes do tempo acabar e votem (em segredo ou de mão levantada). A tela revela se a pessoa era ou não o Impostor.
                </p>
              </div>
            </div>
            <p className="border-t border-white/8 pt-4 text-xs text-[#CBD5E1] leading-relaxed">
              <strong className="text-[#F4F6FA]">Regra de vitória do Impostor:</strong> com mais de 6 jogadores, ele vence quando restarem 2 ou menos não-impostores. Com até 6 jogadores, quando restar apenas mais 1 pessoa. <strong>Mas se o Xerife ainda estiver vivo contra 1 Impostor, a partida continua</strong> para que o Xerife possa eliminá-lo primeiro!
            </p>
          </section>
        </>
      )}

      {selected === 'hideandseek' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#34D399]">Esconde-Esconde</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Escolha ou sorteie quem vai ser o <strong>Procurador</strong> e defina o tempo para todos se esconderem.</li>
            <li>• Quando a busca começar, o Procurador toca em <strong>Achei!</strong> toda vez que encontrar alguém e ganha <strong>+10 pontos por pessoa achada</strong>.</li>
            <li>• Cada pessoa escondida ganha <strong>+2 pontos por minuto completo</strong> que conseguir ficar escondida.</li>
            <li>• Todos os pontos vão direto para o <strong>Pódio Geral</strong>!</li>
          </ul>
        </section>
      )}

      {selected === 'impostorword' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#C084FC]">Descubra o Impostor</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Passe o celular em segredo: todo mundo recebe a <strong>mesma palavra</strong>, mas o Impostor recebe uma <strong>palavra diferente e parecida</strong>.</li>
            <li>• Ninguém é avisado se é o Impostor — ele precisa prestar atenção nas dicas para descobrir e não ser pego!</li>
            <li>• Na roda, todos falam uma dica e depois usam os dois botões: <strong>Reportar alguém</strong> (para acusar/eliminar) ou <strong>Seguir jogo</strong> (para continuar mais uma rodada).</li>
          </ul>
        </section>
      )}

      {selected === 'parkour' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#FB923C]">Construtor de Parkour</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Cada jogador tem um tempo (padrão <strong>1 minuto</strong>, editável) para criar seu parkour mais difícil.</li>
            <li>• Blocos disponíveis: <strong>Bloco</strong>, <strong>Móvel ↔</strong>, <strong>Móvel ↕</strong>, <strong>Espinho</strong>, <strong>Torreta</strong> (girável), <strong>Gelo</strong> (escorregadio), <strong>Vento</strong> (girável — acelera, freia ou levanta) e <strong>Flag (Checkpoint)</strong>.</li>
            <li>• O <strong>detector de possibilidade</strong> simula a física real (pulos, gelo, vento e plataformas móveis) para confirmar se a Flag é alcançável.</li>
            <li>• Se o tempo acabar sem um Checkpoint possível, o mapa é <strong>desconsiderado</strong>.</li>
            <li>• Depois todos são sorteados para jogar a <strong>torre alta</strong> de <strong>outra pessoa</strong> no controle estilo <strong>Game Boy gigante</strong>: direcional pros lados e botão <strong>A</strong> apenas para pular!</li>
          </ul>
        </section>
      )}

      {selected === 'bridge' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#FDE047]">Ponte Colorida</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Digite o <strong>tempo livre</strong> por pessoa (em segundos ou minutos).</li>
            <li>• O primeiro jogador recebe um <strong>tema secreto</strong>. Se não souber desenhar, pode tocar em <strong>trocar e excluir</strong> — o app lembra o que ele não sabe!</li>
            <li>• Os próximos jogadores <strong>não recebem o tema</strong>: apenas completam e melhoram o desenho que a pessoa anterior deixou.</li>
            <li>• No final, o tema aparece no topo, todos dão uma nota de <strong>1 a 5 estrelas</strong>, e você pode <strong>salvar no mural</strong> ou <strong>baixar o desenho</strong>.</li>
          </ul>
        </section>
      )}

      {selected === 'chess' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#A3E635]">Xadrez (1x1 e 2x2)</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Escolha entre <strong>1×1 clássico</strong> ou <strong>2×2 em dupla</strong>.</li>
            <li>• No modo 2×2, os lances seguem a ordem alternada dos times: <strong>Brancas 1 → Pretas 1 → Brancas 2 → Pretas 2</strong>.</li>
            <li>• Cada jogada recebe um selo automático no tabuleiro: <strong>!! Brilhante</strong>, <strong>! Excelente</strong>, <strong>✓ Boa</strong>, <strong>?! Imprecisão</strong>, <strong>? Erro</strong> ou <strong>?? Erro grave</strong>.</li>
          </ul>
        </section>
      )}

      {selected === 'rps' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#F472B6]">Pedra, Papel e Tesoura</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Duelo para <strong>2 jogadores</strong> no mesmo celular.</li>
            <li>• O Jogador 1 escolhe em segredo e a tela <strong>escurece por 2 segundos</strong> avisando que ele já confirmou — ninguém espera à toa!</li>
            <li>• Depois o Jogador 2 escolhe e a tela mostra uma <strong>animação</strong> de quem venceu (pedra esmaga tesoura, tesoura corta papel, papel cobre pedra).</li>
          </ul>
        </section>
      )}

      {selected === 'lava' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#FB923C]">Chão de Lava</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Não precisa colocar nomes! Escolha se vão brincar <strong>Dentro de casa</strong> ou <strong>Fora de casa</strong>.</li>
            <li>• Digite <strong>qualquer tempo</strong> em segundos ou minutos (ou toque em um atalho rápido).</li>
            <li>• Com a <strong>Chuva de Lava</strong> ativada, a cada 1 minuto há <strong>20% de chance</strong> de tocar um alarme rápido para subir em algo imediatamente!</li>
          </ul>
        </section>
      )}

      {selected === 'whatisit' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#22D3EE]">O que é isso?</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Uma pessoa é sorteada para ver a imagem secreta (jogos famosos como <strong>Roblox</strong>, <strong>Minecraft</strong>, apps, comidas e itens do dia a dia).</li>
            <li>• Defina o tempo da rodada de <strong>2 a 9 minutos</strong>.</li>
            <li>• Dê dicas sem facilitar logo de cara — com o tempo passando, você pode ir facilitando um pouco.</li>
            <li>• Não soube explicar? Use <strong>Trocar imagem</strong> para sortear outra.</li>
            <li>• Quem acertar ganha <strong>+1 ponto</strong> e vai na próxima rodada (ou pode passar para o próximo).</li>
          </ul>
        </section>
      )}

      {selected === 'simon' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#FBBF24]">Disco de Sons</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• O disco acende e toca notas em ordem. Repita tocando ou <strong>arrastando o dedo</strong> nas cores indicadas.</li>
            <li>• Nos modos <strong>Misto</strong> e <strong>Arrastar</strong>, aparecem combos onde você segura e desliza entre teclas vizinhas ou pelo disco inteiro.</li>
            <li>• Cada rodada completa vale <strong>100 pontos</strong>, cada toque certo vale <strong>+5 pts</strong> e cada arraste certo vale <strong>+15 pts</strong>.</li>
            <li>• Você pode jogar livre (até errar) ou definir um limite de rodadas.</li>
            <li>• Todos os resultados ficam salvos na tabela de recordes até alguém ultrapassar.</li>
          </ul>
        </section>
      )}

      {selected === 'rpg' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#C084FC]">Modo RPG</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Escolha ou sorteie um <strong>Mestre</strong> para narrar e guiar a história (título livre ou sugestão pronta).</li>
            <li>• O app controla automaticamente o <strong>turno</strong> de cada jogador participante.</li>
            <li>• Na sua vez, descreva ou escolha uma ação e role o <strong>dado D12 animado</strong> — a sorte define o resultado (de Falha Crítica a Crítico).</li>
            <li>• Tudo é salvo automaticamente no <strong>Diário da História</strong>, com nome, ação, número tirado e consequência.</li>
            <li>• O Mestre pode editar qualquer ficha a qualquer momento: vida, magia, ferimentos, classe, anotações e recursos personalizados.</li>
          </ul>
        </section>
      )}

      {selected === 'colors' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#F472B6]">Correr Atrás de Cores</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Escolha ou sorteie quem vai ser o <strong>Juiz</strong> (que segura o celular durante a rodada).</li>
            <li>• A tela pede um objeto de uma cor específica. Todos correm para trazer algo até o Juiz.</li>
            <li>• Se o Juiz aceitar o item, dá <strong>+1 ponto</strong> para o jogador e pode anotar o objeto para <strong>não repetir</strong>.</li>
            <li>• Se ninguém tiver algo daquela cor, toque em <strong>Não tem (excluir)</strong> para pular e adicionar às exclusões.</li>
            <li>• Quando todas as 12 cores forem excluídas, o app limpa a lista automaticamente e recomeça o baralho.</li>
          </ul>
        </section>
      )}

      {selected === 'velha' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#38BDF8]">Jogo da Velha (Rei da Mesa)</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• O jogo sorteia dois jogadores da lista e mostra quem é <strong>X</strong> e quem é <strong>O</strong>.</li>
            <li>• Quem <strong>vencer</strong> ganha <strong>+1 ponto</strong> e permanece na mesa.</li>
            <li>• Quem <strong>perder</strong> sai e volta para o fim da fila para dar lugar ao próximo.</li>
            <li>• Em caso de empate, jogam uma revanche com lados trocados.</li>
            <li>• O primeiro jogador a alcançar <strong>10 pontos</strong> é o campeão!</li>
          </ul>
        </section>
      )}

      {selected === 'shapes' && (
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#34D399]">Caça às Formas</h2>
          <ul className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
            <li>• Separe 5 pequenas formas geométricas (Quadrado, Triângulo, Círculo, Losango e Estrela).</li>
            <li>• O app sorteia quem vai esconder — <strong>sem repetir ninguém</strong> até todos terem ido.</li>
            <li>• O escondedor escolhe a dificuldade (Fácil, Médio, Difícil) ou sorteia no aleatório.</li>
            <li>• A cada intervalo escolhido (ex: 1 minuto), o sino toca e o escondedor é obrigado a dar uma dica.</li>
            <li>• Quem achar uma forma corre até o celular, marca a forma e registra seu nome. O cronômetro para quando as 5 forem achadas.</li>
          </ul>
        </section>
      )}

      <section className="rounded-3xl border border-[#F59E0B]/30 bg-[#131A27] p-5 flex items-start gap-4">
        <Sparkles className="h-5 w-5 shrink-0 text-[#F59E0B] mt-0.5" />
        <div>
          <h3 className="text-sm font-bold text-[#F4F6FA]">Dica para a festa</h3>
          <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
            Deixe o volume alto para escutar a sirene, o dado D12 e as notas do Disco de Sons. No Murder Mystery, o som ao revelar o papel é exatamente igual para todos — ninguém descobre o Impostor pelo ouvido.
          </p>
        </div>
      </section>
    </div>
  );
}
