# Painel do dono na linguagem da home — design

Data: 24/12/2026. O dono do projeto pediu para reformular a área do dono da arena no mesmo caminho da home do jogador. Viu a proposta navegável (20 telas) e escolheu o caminho recomendado. Aprovou este documento em 25/12/2026, e o plano de construção está em `docs/superpowers/plans/2026-12-25-painel-dono.md`. Antes disso, o texto passou por uma leitura crítica de quem construiria; os três pontos que ela achou estão resolvidos aqui.

Emenda `2026-10-24-visual-novo-design.md` nas partes "Quadras e Arena (dono)", "Reservas do dono" e "Números da agenda do dono". Onde os dois divergem, vale este. As regras de reserva, pagamento, fotos e horários dos outros documentos continuam iguais.

- **Dono** é o dono da arena, que usa o painel. **Dono do projeto** é quem aprova este documento.
- **Desenho:** [Replay: novo painel do dono](https://claude.ai/artifact/GyyePgujPFGbt7ps7isNBf) (link privado do dono do projeto). O desenho manda na aparência; este documento manda nas regras e nos textos. O que ficou diferente está em "Onde o desenho fica diferente". Em 25/12 o desenho ganhou a aba "Agora" e a página "O celular ao longo do dia", com a primeira tela às 17h40, 19h20 e 21h30.

## Por que

- A home do jogador mudou em 21/12 e o painel ficou com o visual anterior. Parecem dois produtos.
- O dono abre o painel para saber quem joga hoje, o que está livre e se alguma câmera parou. Hoje ele cai numa lista de quadras que quase nunca muda, e a agenda fica a um toque.
- A agenda de hoje não deixa comparar duas quadras na mesma hora: são caixinhas quadra por quadra, em páginas de 12.
- Medido em 24/12 num celular de 390×844, em que as barras do navegador deixam uns 664 px à vista: o menu não cabe (o "Sair" passa da borda); a lista de reservas do dia só começa a 624 px do topo; dentro da quadra, "Horários e preços" começa a 882 px, depois de nome e fotos; a Arena tem sete campos um embaixo do outro, e o mapa só aparece a 1.072 px.

**Sucesso** (proposta minha): abrindo o painel no celular, a qualquer hora do dia e sem rolar para baixo, o dono vê quem está jogando agora, quem vem em seguida e o que está livre. Cancelar ou bloquear leva até três toques. E o painel e a home parecem o mesmo produto.

## Decisões antigas que mudam

Todas foram avisadas junto com a proposta; ficam aqui para confirmar.

| Antes | Agora |
|---|---|
| O painel abre em Quadras | Abre na Agenda |
| Menu: Quadras, Reservas, Arena | Agenda, Quadras, Arena |
| Calendário do mês sempre aberto no computador | 10 dias à vista e "Ver o mês" |
| Caixinhas por quadra, em páginas de 12 | Quadro com as quadras lado a lado, sem páginas: "Agora" (que abre primeiro), Manhã, Tarde e Noite |
| "A receber em janeiro" | "em reservas até o fim de janeiro", porque a soma inclui o que já foi pago online |
| "Bloquear o dia todo" | "Escolher os 6 livres do dia", dentro da barra de baixo |
| QR no fim de Quadras | QR na Arena |
| "Clipes" | "Lances gravados" |
| Lista de quadras com foto de capa, contagem de fotos e selo "Recebendo reservas" | Desenho de cada quadra com a luz da câmera; aviso só quando faltam horários |
| "Sair" no topo do celular | No fim da Arena; no computador continua no topo |

## Metas

1. O painel abre na Agenda, com as quadras lado a lado na mesma hora.
2. Ver, cancelar, bloquear e desbloquear no mesmo lugar: tocar num horário abre uma barra embaixo, sem sair da tela.
3. Câmera parada aparece na abertura da Agenda, sem o dono precisar procurar.
4. Horários e preços da semana inteira à vista no computador; um dia por vez no celular.
5. A aparência da home: abertura com a quadra à noite, mesma letra, mesmas cores, tema claro e escuro.
6. No celular, as três telas ficam no polegar, numa barra fixa embaixo.

## Não metas

- Controle de "pago na arena", taxa da Strukti e situação do estorno.
- Criar reserva em nome de um jogador. Continua sendo bloqueio com motivo ("Reserva por telefone, João").
- Dono cadastrar quadra, câmera ou botão. É a Strukti que faz.
- Mostrar quem está no meio do pagamento. O horário segurado por até 10 minutos aparece livre, como hoje; se o dono tentar bloquear, ele é pulado e o aviso diz isso.
- Agenda ao vivo, com reservas entrando sozinhas na tela.
- Desbloquear vários horários de uma vez. Continua um por vez, como hoje.
- Gráficos e relatórios.

## Anti-metas (seria fracasso mesmo funcionando)

- As de 24/10 continuam: computador parecendo celular esticado, listas infinitas de texto puro, tela sem caminho de volta, logo da Strukti chamando mais atenção que o nome Replay.
- A abertura bonita empurrar a agenda para fora da primeira tela do celular. Limite: a 390×664 (um celular de 390×844 com as barras do navegador) e com aviso de câmera na tela, os blocos começam até 460 px do topo e pelo menos 2 horas ficam à vista (1 hora e meia, se houver horários de 30 minutos).
- Virar painel de números, com cartões de estatística e selos coloridos em tudo.
- Cancelar ou apagar com um toque só.
- O dono não saber em que quadra e hora está mexendo. A barra sempre diz quadra, dia e horário.

## Restrições

- pt-BR, WCAG AA, celular primeiro, sem Tailwind e sem bibliotecas de UI novas.
- **Sem JavaScript** continuam funcionando: ver a agenda, trocar dia, período e quadra, buscar, cancelar, bloquear, desbloquear, salvar quadra e arena, mexer nas fotos, assistir e apagar lances. Criar e editar horários continua precisando de JavaScript, como hoje.
- Nenhuma tabela, coluna, API ou regra de reserva nova. A área do jogador, o `/admin` e o worker não mudam de aparência nem de comportamento.
- Segurança igual à de hoje: cada página e cada ação confere a sessão e usa só a arena dela; id de outra arena é tratado como inexistente; depois de uma ação, a volta só aceita caminho da própria agenda; do jogador, só o nome aparece, e ele nunca entra num aviso que vem pela URL.
- Alvos de toque: 48 px nos botões que fazem algo, nos campos e na barra de baixo; no mínimo 44 px em dias, períodos, quadras e blocos do quadro.

## Abordagens

**A. Uma linha por quadra, horas para o lado** (como a home):

```
             18h        19h  |19h20  20h        21h         22h
Campo 1   [ Rafael   ][ Juliana   ][ Time X   ][ livre 220 ][ livre 220 ]
Campo 2   [ riscado  ][ riscado   ][ Carla    ][ livre 220 ][ livre 220 ]
Areia 1   [ Marina   ][ Pedro     ][ livre 160 ][ Bia      ][ livre 160 ]
```

**B. Uma coluna por quadra, horas descendo** (como agenda de papel):

```
        Campo 1     Campo 2     Areia 1
18h     Rafael      /////////   Marina
19h     Juliana     /////////   Pedro
-19h20-----------------------------------
20h     Time X      Carla       livre 160
21h     livre 220   livre 220   Bia
```

**C. A lista de caixinhas de hoje, com roupa nova.**

| | A favor | Contra |
|---|---|---|
| A | É a leitura da home; cabem muitas quadras, porque a tela cresce para baixo | No celular cabe uma quadra por vez, com horários rolando de lado: não dá para comparar |
| B | No celular dá para comparar as quadras na mesma hora | No computador aperta com muitas quadras e deixa a tela alta |
| C | Menor mudança | Não resolve a comparação, que é o motivo da reforma |

**Escolhida pelo dono do projeto em 24/12: A no computador, B no celular.** São os mesmos dados e os mesmos blocos; só a direção muda com a largura da tela.

## As telas

### Caminhos (decisão minha)

| Caminho | O que é |
|---|---|
| `/painel` | Agenda. É aqui que o dono cai depois de entrar |
| `/painel/quadras` | Lista de quadras (era `/painel`) |
| `/painel/quadras/<id>` | Uma quadra, como hoje; a volta é "Quadras" |
| `/painel/arena` | Arena, como hoje, agora com o QR |
| `/painel/reservas?…` | Leva para `/painel?…` com os mesmos parâmetros. Fica para sempre: e-mails já enviados têm esse link |

O link "Agenda do dia" dos dois e-mails ao dono passa a ser `/painel?dia=…`.

### Topo e menu

- **Computador:** barra fixa em cima com Replay "por Strukti", nome da arena, Agenda, Quadras, Arena, "Sair" e o botão de tema. Transparente sobre a abertura e escura ao rolar, como na home.
- **Celular:** em cima, só Replay e o botão de tema. Embaixo, barra fixa com ícone e nome: Agenda, Quadras, Arena. Ela respeita a área segura do aparelho e não sai na impressão. "Sair da conta" fica no fim da Arena.
- A página de uma quadra conta como Quadras no menu.
- As quatro telas abrem com uma faixa escura, nos dois temas. Agenda e a página de uma quadra mostram a quadra à noite; Quadras e Arena têm só a faixa.
- A quadra à noite é a imagem da home, parada, sem bola nem animação (decisão minha: é tela de trabalho, aberta várias vezes ao dia). O tipo segue a regra da home: pelo esporte e, sem esporte, pelo nome da quadra. No celular é a mesma imagem larga, à direita, sumindo por baixo do texto.

### Estados da câmera (decisão minha)

Vale a primeira linha que servir. As três telas usam a mesma regra.

| Estado | Quando | Cor | Na Agenda | Em Quadras e na quadra |
|---|---|---|---|---|
| Sem câmera | Não há câmera cadastrada | neutra | "Sem câmera" | "Sem câmera" |
| No ar | O sistema viu a câmera nos últimos 60 segundos (o "Online" de hoje) | ciano | "Câmera no ar" | "Câmera no ar" |
| Falta o botão | A quadra não tem botão ativo | neutra | "Ainda não grava" | "Câmera instalada" e "Sem botão de replay" |
| Nunca conectou | Tem botão, mas o sistema nunca viu a câmera | neutra | "Ainda não grava" | "Câmera ainda não conectou" |
| Sem sinal | Tem botão, já conectou e não aparece há 60 segundos | vermelha | "Sem sinal" | Em Quadras, "Câmera sem sinal desde 16h12"; na quadra, "Câmera sem sinal" e, ao lado, "vista hoje às 16h12" |

Só "sem sinal" é alerta. O sistema só se conecta a câmera com botão ativo (`db/migrations/0020_cameras_arena_ativa.sql`): se a falta do botão contasse como "sem sinal", a quadra ficaria em vermelho para sempre, mandando o dono conferir a tomada à toa. `listarQuadras` e `detalheQuadra` já devolvem tudo o que a regra precisa.

### Agenda: abertura

- **Título:** as reservas do dia escolhido, somando manhã, tarde e noite: "16 reservas hoje", "1 reserva amanhã", "Nenhuma reserva na sexta".
- **Linha:** "**63** nesta semana" (de hoje até domingo) e "**R$ 29.160** em reservas até o fim de janeiro" (de hoje até o último dia do mês atual). A linha não muda com o dia nem com o mês aberto no calendário. No celular o "em reservas" some da vista, mas continua para leitor de tela.
- **O que conta:** só reserva de jogador confirmada, no dia em que começa. Bloqueio e cancelada não contam. É a conta de hoje.
- **Câmeras, ao lado do poste da cena:**
  - "2 câmeras no ar", em ciano, abre Quadras. Sem nenhuma no ar, não aparece.
  - "Campo 2 sem sinal", em vermelho, abre aquela quadra. Com mais de uma parada: "2 câmeras sem sinal", que abre Quadras.
  - Câmera que ainda não grava e quadra sem câmera não viram aviso aqui.
  - No celular aparece só o aviso vermelho, embaixo dos números. Com tudo certo, nada.
- Arena sem nenhuma quadra: título "Nenhuma quadra cadastrada", linha "A Strukti cadastra as quadras da sua arena." e mais nada.

### Agenda: dia, quadra e período

- **Dias:** 10 dias a partir de hoje, cada um com nome ("hoje", "amanhã", "sáb"), número e "9 reservas".
- **Mês:** "Ver o mês" troca a faixa pelo calendário no mesmo lugar; "Ver 10 dias" volta. No celular, "Mês" fica no fim da faixa, sempre à vista. O calendário começa no domingo, mostra a contagem de cada dia, apaga os que passaram e marca hoje. As setas e os dias vão do primeiro dia de 3 meses atrás até hoje + 30 dias, como hoje; fora disso, o dia não é clicável.
- **Quadras:** "Todas as quadras" e um botão por quadra, com a miniatura dela. Tocar na que está acesa volta para todas. O filtro vale para tudo na tela: título, linha, câmeras, contagens, quadro, canceladas e busca. Arena com uma quadra só não mostra esses botões.
- **Períodos:** Manhã (até 12h), Tarde (12h às 18h) e Noite (a partir das 18h), cada um com o número de reservas que começam nele: "Noite (9)". Hoje há mais um, antes dos outros e sem número: **Agora**.
- **Agora** (decisão minha): vai da hora cheia atual até 6 horas depois, sem passar da meia-noite e sem ligar para a virada das 12h e das 18h. Se algo em andamento começou antes dessa hora cheia, abre 30 minutos mais cedo. Mostra o que está em andamento e tudo o que começa dentro dessas horas.
  - Exemplo: às 19h20 mostra das 19h às 24h; com um jogo das 18h às 19h30 rolando, das 18h30 às 24h.
  - O bloco que começou antes encosta na borda, sem canto arredondado desse lado, e mostra o horário inteiro.
  - O motivo: só com Manhã, Tarde e Noite, às 22h o jogo do momento ficaria fora da primeira tela do celular, e às 17h40 o das 18h nem apareceria.
- **Período que abre primeiro** (decisão minha): hoje, Agora. Sem nada em andamento nem por vir nessas horas, o próximo período com algum horário; sem próximo, o último que teve. Nos outros dias: noite, tarde ou manhã, o primeiro com algum horário.
- **Item que passa da virada** (decisão minha): uma reserva das 17h30 às 19h aparece na Tarde e também na Noite, para não sumir da tela às 18h com o jogo rolando. A contagem é só no período em que ela começa.
- Trocar de dia limpa período, escolha, aviso e busca, e mantém a quadra e o mês aberto. Trocar de quadra ou de período limpa só a escolha.

### Agenda: o quadro

**Cabeça:** o dia por extenso ("Quinta-feira, 14 de janeiro"), um resumo e os períodos. No celular, o dia e o resumo só aparecem quando o dia não está aceso na faixa de 10 dias; fora isso, continuam para leitor de tela.

| Situação | Resumo |
|---|---|
| Reservas e livres | "9 reservas e 3 horários livres à noite" |
| Só reservas | "9 reservas, nenhum horário livre à noite" |
| Só livres | "Nenhuma reserva e 3 horários livres à noite" |
| Só bloqueios ou vagos | "Nenhuma reserva nem horário livre à noite" |
| Nada no período | "Sem horários à noite" |
| Dia que passou | "9 reservas à noite" ou "Nenhuma reserva à noite" |

No lugar de "à noite" entra "de manhã", "à tarde" ou, em Agora, "nas próximas horas". Os números contam o que começa no período; "livres" são só os que ainda não começaram. Em Agora, contam as reservas em andamento e as que ainda vão começar.

**Quadras:** sempre em ordem de nome, para cada uma ficar no mesmo lugar todos os dias. No computador: miniatura, nome (abre a quadra), esporte e o estado da câmera. No celular: um traço na cor do piso, o nome e um ícone da câmera, com o texto para leitor de tela. Ali a miniatura fica só nos botões de quadra, para caber mais agenda na primeira tela (decisão minha).

**Horas:** vão da hora cheia do primeiro item visível até a hora cheia do último, somando todas as quadras; em Agora, nunca antes do começo dele. A régua marca as horas cheias e fica presa: em cima no computador, à esquerda no celular. Hoje, uma linha marca o agora, com a hora escrita, se ele estiver dentro das horas mostradas. Ela passa por trás dos blocos, para nunca riscar um texto, e a marca de hora que ficaria embaixo dela some.

**Blocos:**

| Bloco | Mostra | Ao tocar |
|---|---|---|
| Reserva por vir | nome, "18h às 19h", "R$ 220 pago" (online) ou "Receber R$ 220" (na arena) | barra com "Cancelar reserva" |
| Reserva em andamento | igual, com a parte já jogada escurecida | barra com "Em andamento" |
| Reserva terminada | igual, apagada; na arena vira "R$ 220 na arena" | barra com "Já terminou" |
| Bloqueio | motivo e horário, riscado | barra com "Desbloquear", se ainda não começou |
| Livre | hora e preço, só o contorno | entra na escolha para bloquear |
| Vago | "Vago", tracejado: horário de hoje que já começou e ninguém reservou | nada |

- A reserva acende na cor do piso da quadra: verde na grama, areia no beach e no vôlei, azul no padel.
- Cada bloco tem nome completo para leitor de tela: "Rafael Moura, Campo 1, 18h às 19h, R$ 220 pago"; "Bloqueado: manutenção, Campo 2, 18h às 19h"; "Livre, Campo 1, 21h às 22h, R$ 220".
- Cada horário bloqueado é um bloco próprio, mesmo quando foram bloqueados juntos: é assim que o sistema grava e desbloqueia (decisão minha).
- No celular o nome fica no começo do bloco, não no meio: num jogo de 1h30, o nome centralizado cairia fora da primeira tela.
- Jogador que apagou a conta aparece como "Conta apagada", como hoje.
- Reserva é desenhada no horário em que foi feita, mesmo que o dono tenha mudado os horários da quadra depois.
- **Dia que passou** mostra só o que aconteceu: reservas e bloqueios. Não mostra livre nem vago, porque os horários de hoje podem não ser os daquele dia.
- **Quadra vazia no período:** hoje ou em dia por vir, "Sem horários à noite" (em Agora, "Sem horários nas próximas horas") e o link "Criar horários", que abre os horários daquela quadra já naquele dia da semana. Em dia que passou, "Sem reservas à noite".
- **Legenda:** "Toque numa reserva para ver ou cancelar, e nos horários livres para bloquear." e "Riscado: bloqueado por você".

**Horários curtos** (decisão minha):

- Computador: quando o menor item da linha ocupa menos de 9,5% das horas mostradas (a regra da home), a linha vira uma sequência de blocos que quebra em mais de uma fileira, cada um com a própria hora. Nessa linha o agora não é desenhado.
- Celular: uma hora tem 68 px de altura e cresce até o menor bloco visível ter 44 px. Vale para todas as colunas, para as horas continuarem alinhadas.
- O que não couber no bloco some nesta ordem: horário, valor, segunda linha do nome. A barra mostra tudo.

**Muitas quadras:** no computador, a página cresce para baixo. No celular, cada coluna tem pelo menos 7rem e o quadro rola de lado, com as horas presas; a página em si não rola de lado.

**Canceladas:** embaixo do quadro, "Canceladas hoje" ou "Canceladas neste dia", com as do dia inteiro: nome, "Areia 1, das 18h às 19h" e "Cancelada pelo jogador" ou "Cancelada pela arena: motivo". Sem nenhuma, a parte não aparece. Bloqueio removido não aparece mais.

### Agenda: barra "Horário escolhido"

Aparece embaixo quando algo está escolhido; no celular, logo acima do menu. Sempre mostra a miniatura e o nome da quadra, o dia, o horário e um "Fechar".

| Escolha | Barra |
|---|---|
| Reserva | Nome, "Campo 1, hoje das 20h às 21h", valor e "pago online", "a receber na arena" ou, terminada, "na arena". Botão "Cancelar reserva", só antes de começar |
| Cancelando | "Cancelar a reserva de Rafael Moura?" Paga online: "Os R$ 220 pagos online voltam inteiros para o jogador. O horário fica livre e o jogador recebe um e-mail." Na arena, só a segunda frase. Campo "Motivo para o jogador (opcional)", até 120 letras, exemplo "Quadra em manutenção". Botões "Cancelar reserva" e "Manter" |
| Livres | "2 horários livres", "Campo 1, hoje das 21h às 23h" (separados: "das 18h às 19h e das 21h às 22h"), soma dos preços. Campo "Motivo do bloqueio", obrigatório, até 60 letras, exemplo "Reserva por telefone, João". Botão "Bloquear horário" ou "Bloquear 2 horários" |
| Bloqueio | Motivo, "Campo 1, hoje das 18h às 19h. Bloqueado por você." Botão "Desbloquear", só antes de começar |

- Escolhe-se uma reserva, ou um bloqueio, ou vários livres **da mesma quadra**. Tocar num livre de outra quadra começa de novo. Tocar de novo no mesmo bloco tira da escolha.
- "Escolher os 6 livres do dia" aparece quando a quadra tem mais livres do que os escolhidos. Vale para o dia inteiro, inclusive os outros períodos. O limite de 48 por vez continua: passando disso, escolhe os 48 primeiros.
- Bloquear sem motivo: "Escreva o motivo para bloquear", no próprio campo.
- Erro do servidor (a reserva começou, por exemplo) aparece na barra, que continua aberta com o que foi escrito. As mensagens são as de hoje.
- **Com JavaScript** a escolha é na hora, sem ir ao servidor e sem encher o histórico do navegador. Esc fecha e devolve o foco ao bloco. A barra nunca tampa o bloco escolhido: se tampar, a tela rola.
- **Sem JavaScript** cada bloco é um link que recarrega a página com a escolha na URL, e "Cancelar reserva", "Manter" e "Fechar" também são links.

### Agenda: avisos, busca e volta para a aba

**Avisos** depois de uma ação, em cima do quadro. São textos fixos, montados só com números:

- "Reserva cancelada. O horário voltou a ficar livre e o jogador vai receber um e-mail."
- "1 horário bloqueado. Ninguém consegue reservar." ou "3 horários bloqueados. Ninguém consegue reservar." Com pulados, a segunda frase é a de hoje: "1 pulado (já ocupado ou começado)."
- "Horário desbloqueado. Os jogadores já podem reservar."

**Busca** pelo nome do jogador, em qualquer dia:

- Campo "Nome do jogador"; no celular, a lupa abre o campo.
- O resultado entra no lugar do quadro; dias e quadras continuam em cima.
- "Reservas de “Juliana”" e "26 reservas encontradas, da mais nova para a mais antiga", 10 por página, como hoje, com "Página 1 de 3" e setas.
- Cada uma mostra miniatura, nome, "Campo 1, hoje, das 18h às 19h" e "R$ 220 pago online" ou "R$ 160 na arena". Cancelada mostra "Cancelada pelo jogador" ou "Cancelada pela arena" no lugar do valor.
- "Ver no dia" abre o dia e o período certos, com a reserva escolhida, e mantém a quadra filtrada. Cancelada abre só o dia. Reserva mais velha que o calendário não tem o botão.
- Nenhuma: "Nenhuma reserva com esse nome. Confira a grafia ou busque só pelo primeiro nome." Menos de 2 letras: "Digite pelo menos 2 letras do nome."
- "Voltar para a agenda" sai da busca.

**Volta para a aba** (decisão minha): quando o dono volta para a aba depois de 1 minuto ou mais fora, a Agenda busca os dados de novo, sem perder o que está escolhido ou escrito. Sem isso, o celular mostraria a agenda de ontem como se fosse a de hoje. Se a escolha deixou de existir, ela cai.

### Agenda: contrato da URL

```
/painel?dia=AAAA-MM-DD&periodo=agora|manha|tarde|noite&quadra=<id>
       &ver=mes&mes=AAAA-MM
       &busca=<nome>&pagina=<n>
       &reserva=<id>&cancelar=1
       &livres=<id da quadra>.<AAAA-MM-DD>.<início>-<fim>.<início>-<fim>
       &ok=…  ou  &bloqueados=<n>&pulados=<n>
```

| Parâmetro | Vale quando | Senão |
|---|---|---|
| `dia` | Está na faixa do calendário | Hoje |
| `periodo` | É um dos quatro; `agora` só vale hoje | O período que abre primeiro. Com uma `reserva` válida que não aparece nele, o período em que ela começa |
| `quadra` | É da arena da sessão | Todas |
| `ver`, `mes` | `mes` só conta com `ver=mes` e dentro da faixa | O mês do dia escolhido |
| `busca`, `pagina` | `pagina` só conta na busca | Sem busca, página 1 |
| `reserva` | É reserva ou bloqueio confirmado do dia e da quadra mostrados | Nada escolhido |
| `cancelar=1` | A reserva escolhida ainda pode ser cancelada | Barra normal |
| `livres` | O dia é o da tela, e os minutos desde 0h (`1260-1320`) são de horários da quadra que continuam livres. O dia vai junto porque o endereço de hoje não leva `dia`: aberto de novo amanhã, ele não pode escolher os horários de amanhã | Os que não valem saem da escolha |
| `ok`, `bloqueados`, `pulados` | Valores exatos de hoje | Sem aviso |

- Valor inválido nunca dá erro: é ignorado.
- Depois de uma ação, a volta perde `reserva`, `cancelar` e `livres`, para a barra fechar.
- Trocar dia, período, quadra ou mês não faz a tela pular para o topo quando há JavaScript.

### Quadras

| Situação | Título | Linha |
|---|---|---|
| Todas no ar | "3 câmeras no ar" | "Todas as câmeras instaladas estão gravando." |
| Uma só, no ar | "1 câmera no ar" | "A câmera instalada está gravando." |
| Uma sem sinal | "2 câmeras no ar, 1 sem sinal" | "Campo 2 sem sinal desde 16h12. Confira a tomada e a internet da câmera." |
| Várias sem sinal | "1 câmera no ar, 2 sem sinal" | "Confira a tomada e a internet das câmeras sem sinal." |
| Nenhuma no ar, alguma sem sinal | "Nenhuma câmera no ar" | A mesma de uma ou de várias |
| Nenhuma sem sinal, alguma que ainda não grava | "2 câmeras no ar" ou "Nenhuma câmera no ar" | "Campo 3 ainda não grava lances. Fale com a Strukti." ou "2 quadras ainda não gravam lances. Fale com a Strukti." |
| Nenhuma câmera | "Nenhuma câmera instalada" | "A Strukti instala a câmera e o botão que gravam os lances." |
| Nenhuma quadra | "Nenhuma quadra cadastrada" | "A Strukti cadastra as quadras da sua arena." |

Cada quadra aparece desenhada de cima, na cor do piso, com a luz da câmera: ciano acesa, vermelha tracejada quando está sem sinal, sem luz quando não há câmera ou ela ainda não grava. Ao lado ou embaixo:

- Nome, que abre a quadra. O bloco inteiro é clicável.
- "Society, a partir de R$ 140" (o "a partir de" de hoje, com "/h" quando já aparece). Sem horários: "Society. Sem horários, não recebe reservas" e o link "Criar horários".
- O estado da câmera, com os textos da tabela "Estados da câmera".
- "1 botão instalado", "2 botões instalados" ou "Sem botão de replay". Quando há botão mas a câmera está sem sinal ou nunca conectou: "O botão não salva lances sem a câmera".

No fim: "Abra uma quadra para mudar horários, preços e fotos. Para instalar ou trocar câmera e botão, fale com a Strukti."

### Uma quadra

**Abertura:** "Quadras" para voltar, nome da quadra, "Society, a partir de R$ 140" e a cena do tipo dela, com o estado ao lado do poste (no celular, em lista embaixo do nome):

- "Câmera no ar", "vista há menos de 1 min"; "Câmera sem sinal", "vista hoje às 16h12"; "Câmera ainda não conectou"; "Câmera instalada"; ou "Sem câmera".
- "Botão", "último aperto hoje às 19h12" ou "nunca apertado"; sem botão ativo, "Sem botão de replay". Com mais de um botão ativo, vale o aperto mais recente. Hoje a tela diz "visto em", mas o sistema só vê o botão quando alguém aperta (decisão minha).
- Sem sinal: "Sem a câmera, o botão não salva lances. Confira a tomada e a internet da câmera. Se não voltar, chame a Strukti."
- Falta o botão: "Esta quadra ainda não grava lances. Falta o botão, que a Strukti instala."
- Nunca conectou: "Esta quadra ainda não grava lances. A câmera ainda não conectou. Fale com a Strukti."
- Sem câmera: "Esta quadra ainda não grava lances. A Strukti instala a câmera e o botão."

**1. Horários e preços** vem primeiro.

- Computador: a semana inteira, uma linha por dia, de segunda a domingo, com "12 horários" ou "Fechado" e a régua de horas. Cada horário mostra o preço. As horas vão do primeiro ao último horário da semana.
- Celular: os sete dias em abas, com a contagem, e só o dia escolhido, com hora e preço em cada horário. Abre no dia da semana de hoje ou no que veio da Agenda (`?semana=0` a `6`, domingo é 0; valor inválido é ignorado).
- Horário curto demais para o preço caber (menos de 5,5% das horas da semana): a semana inteira vira sequência de blocos com hora e preço.
- Tocar num horário abre a barra de baixo: Início, Fim, Preço (R$), "Salvar" e "Apagar". Se ele tem reservas por vir, o aviso de hoje aparece ali: "Esse horário tem 3 reservas futuras; elas continuam valendo como foram feitas."
- "Apagar" pede confirmação: "Apagar o horário das 18h às 19h de quinta?", "Apagar" e "Manter".
- Erros no próprio campo: "Bate com o horário das 18h às 19h. Mude o início ou o fim." e "O fim precisa ser depois do início."
- **"Novo horário"** abre um painel lateral (tela inteira no celular) com "Vários de uma vez", que vem primeiro, e "Um horário". Vem preenchido com o primeiro vão livre de 1 hora ou mais a partir das 8h e com a duração e o preço do primeiro horário do dia. Mostra a prévia, risca os que batem com outro e diz quantos vai criar: "Criar 5 horários". Durações de hoje: 30, 45, 60, 90 e 120 minutos.
- **"Copiar um dia"** abre outro painel lateral: de qual dia, para quais dias, e "Os horários que já existem nesses dias ficam como estão."
- Semana sem nenhum horário: "Nenhum horário ainda. Sem horários, a quadra não recebe reservas." e "Novo horário".

**2. Fotos da quadra**, ao lado de **Nome e esporte** no computador.

- "3 de 6", a primeira com a marca "Capa". Tocar numa foto mostra "Usar como capa", "Mover antes", "Mover depois" e "Apagar", que confirma: "Apagar a foto 2? Não dá para desfazer."
- Sem JavaScript, as mesmas ações ficam embaixo de cada foto.
- Formatos, limites e mensagens de hoje continuam. Nome até 60 letras e esporte até 40, os dois editáveis.

**3. Lances gravados:** os 50 mais recentes.

- Cada um com a capa, "Hoje às 19h12", duração e "Apagar", que confirma: "Apagar o lance? O vídeo é apagado de vez. Não dá para desfazer."
- Tocar na capa abre o vídeo ali mesmo. O vídeo só carrega quando é aberto. Lance sem capa mostra um fundo neutro.
- Situação só quando não é "pronto": "Na fila", "Processando", "Parcial" ou "Falhou", com "Motivo: …". Na fila e processando não têm "Apagar", como hoje.
- "Atualizar lista" continua. Sem armazenamento configurado: "Vídeos indisponíveis no momento." Vazio: "Nenhum lance. Eles aparecem aqui quando alguém aperta o botão da quadra."
- A tela não promete por quantos dias o lance fica guardado.

**4. Dados do equipamento** (decisão minha): um bloco fechado no fim, com o que a tela já mostra hoje (nome e SN da câmera; de cada botão, quando foi criado, o último aperto e se foi revogado). Serve para passar à Strukti.

### Arena

- **Abertura:** nome da arena e "É assim que os jogadores encontram a arena no mapa e na busca."
- **Dados:** nome; rua e número; bairro (opcional) e CEP; cidade e UF, lado a lado, com o mapa ao lado no computador e embaixo no celular. "Salvar arena" e as três mensagens de hoje continuam. Com endereço no mapa: "É aqui que a arena aparece para os jogadores." Sem: "Salve o endereço para a arena aparecer no mapa."
- **QR code da arena:** a folha de hoje, com o mesmo texto, o endereço e a assinatura da Strukti. Ao lado: "Um só para todas as quadras. O jogador aponta a câmera do celular, entra na conta e vê os lances dele." e "Imprima e deixe perto da saída da quadra." Botão "Imprimir QR code": no papel sai só a folha.
- **Fotos da arena:** "3 de 10", com as ações das fotos da quadra.
- No celular, "Sair da conta" fecha a página.

## Textos e formatos

- Hora: "18h", "19h20", "das 18h às 19h". Fim à meia-noite é "24h", como hoje.
- Valor: "R$ 220" quando é redondo, "R$ 220,50" quando não é.
- Dia numa frase: "hoje", "amanhã", "ontem"; de 2 a 6 dias à frente, "na sexta" ou "no sábado"; nos outros, "em 22 de janeiro". Na barra, os outros dias são "sexta, 15 de janeiro das 20h às 21h".
- Momento: "hoje às 16h12", "ontem às 21h05", "em 10 de janeiro às 9h10". "Sem sinal desde" segue o mesmo: "desde 16h12", "desde ontem às 21h05", "desde 10 de janeiro às 9h10".
- Nome de quadra é texto livre: nenhuma frase usa artigo antes dele ("Campo 2 sem sinal", nunca "O Campo 2").
- Tudo no horário de Brasília.

## Medidas e cores novas

O que não está aqui vem dos tokens do `globals.css` e das medidas da home.

- Cortes da home: celular e tablet em pé até 55,99rem; computador a partir de 56rem; até 68,99rem a coluna das quadras encolhe para 12,75rem e os botões de quadra perdem a miniatura. Conteúdo com até 74,5rem.
- Quadro no computador: linha de 5,75rem, bloco de 4,5rem, coluna das quadras de 17,5rem, miniatura de 6,5 × 4,125rem.
- Quadro no celular: coluna de pelo menos 7rem, traço do piso de 4 px, régua de 2,5rem, 5 px entre blocos.
- Menu de baixo com 3,75rem mais a área segura. Painel lateral com 28rem.

| Cor | Claro | Escuro |
|---|---|---|
| Reserva na grama | `#1f6b4c`, texto branco | igual |
| Reserva na areia | `#c79f62`, texto `#08121d` | igual |
| Reserva no padel | `#0c57ad`, texto branco | igual |
| Reserva terminada | a cor do piso a 26% sobre o fundo, texto suave | a 30% |
| Contorno do livre | `#6f9fd6` | `#4a759f` |
| "Sem sinal" na abertura | `#ff8a80` | igual |

## Onde o desenho fica diferente

O desenho usa dados de exemplo e simplifica. Na construção vale isto:

1. A busca mostra as canceladas, usa 10 por página e respeita a quadra filtrada.
2. Apagar horário e foto pede confirmação, e o aviso de reservas futuras aparece ao editar.
3. Esporte pode ser editado.
4. Entram as situações do lance, o vídeo aberto na lista, os "Dados do equipamento" e a quadra sem horários.
5. Os exemplos não têm câmera que ainda não grava, nem reserva que passa das 12h ou das 18h.

## Cuidados com o que já existe

- `/admin` e "Minhas reservas" usam peças do painel: `textoCamera`, `textoVistoHa`, `textoData`, `mensagemDoErro` e `ERRO_GENERICO` (`app/painel/apresentacao.ts`), `FotosDoDono` e suas ações (`app/painel/fotos`), `Confirmar` (`app/painel/quadras/[id]/formularios.tsx`) e as classes `.cartao`, `.secao` e `.dados`. Texto novo entra em função nova; essas não mudam.
- O login do dono já leva para `/painel` (`app/lib/entrar-unico.ts`): passa a cair na Agenda sem mudar nada ali.
- `revalidatePath("/painel")` em `app/painel/quadras/[id]/actions.ts`, `app/painel/fotos/actions.ts` e nas duas ações de `app/admin/arenas/[id]` existe por causa da lista de quadras. Precisa valer também para `/painel/quadras`.
- `voltaSegura` passa a aceitar só `/painel` com parâmetros, com os mesmos caracteres de hoje. Um formulário aberto antes da troca, com a volta antiga, cai na Agenda de hoje.
- O link dos e-mails está em `app/lib/avisos-email.ts`, pasta do backend: duas linhas, com o teste junto.
- A capa do lance já existe no R2. A área do jogador assina o endereço com `chaveDaCapa`; `clipesDoPainel` ainda não devolve isso.
- O estilo da miniatura da quadra está em `app/home.css`, que só a home carrega.
- `QuadroDeHorarios` da home é do jogador (soma até 4 horários e leva à reserva). O dono precisa de um quadro próprio; as funções de `app/quadro-home.ts` servem de base.
- Testes que mudam junto: `painel-reservas-apresentacao`, `painel-apresentacao`, `horarios-apresentacao`, `avisos-email`, `estilos-painel` e `voltar-telas`. Guardas que continuam valendo: `tema`, `use-server`, `isolamento-plataforma` e `guarda-admin`.

## O que fica com o construtor

- Divisão em arquivos, nomes de componentes e de classes.
- Como a escolha funciona na hora com JavaScript e por link sem ele.
- Quantas consultas fazer e como juntar as contagens quando os 10 dias passam de um mês para o outro.
- Desenho das quadras vistas de cima e dos ícones, seguindo a proposta.
- Transições curtas ao abrir a barra e o painel lateral, respeitando movimento reduzido.
- Como avisar que um toque foi recebido enquanto a página carrega.

## Ordem sugerida

Cada passo pode ser revisado e publicado sozinho. A construção começa numa branch própria, a partir da `main` já com o PR 6, que conserta os testes.

1. Caminhos novos, topo e menu de baixo, com as telas atuais dentro.
2. Agenda.
3. Quadras.
4. Uma quadra.
5. Arena, com o QR.

## Chamadas que fiz sem o dono do projeto (conferir)

1. Hoje abre em "Agora": o jogo do momento e as próximas horas. Manhã, Tarde e Noite ficam ao lado.
2. A Agenda fica em `/painel`, e os links antigos continuam funcionando para sempre.
3. "Em reservas" é sempre do mês atual; não muda com o mês aberto no calendário.
4. Reserva que passa das 12h ou das 18h aparece nos dois períodos.
5. Dia que passou mostra só o que aconteceu, sem os horários livres.
6. As quadras ficam sempre em ordem de nome.
7. A quadra à noite do painel é parada, sem a bola animada da home.
8. "Último aperto" no lugar de "visto" para o botão.
9. SN da câmera e histórico dos botões vão para um bloco fechado no fim da quadra.
10. A Agenda busca os dados de novo quando o dono volta para a aba.
11. Dias, períodos e blocos podem ter 44 px de toque; os botões que fazem algo têm 48 px.
12. "Vários de uma vez" vem primeiro ao criar horários, já preenchido.
13. Câmera sem botão ativo, ou que nunca conectou, não acende alerta vermelho: aparece como "ainda não grava".
14. Horários bloqueados juntos continuam sendo um bloco por horário, e desbloquear é um por vez, como hoje.
15. No celular, o alto de cada coluna tem o nome e um traço na cor do piso, sem a miniatura da quadra.

## Aceite

- Testes novos para as regras puras: Agora (começo, fim, meia-noite e o que está em andamento), período que abre primeiro, item que passa da virada, estados da câmera, horas do quadro, vago, resumo da cabeça, leitura da URL com valores inválidos, `voltaSegura`, avisos, títulos de Quadras e formatos de dia, hora e valor. A suíte inteira, o typecheck e o build passam.
- `/painel/reservas?dia=…` chega ao mesmo dia na Agenda nova, e os e-mails novos já saem com `/painel?dia=…`.
- 375, 768, 1024, 1280 e 1920 px, nos dois temas: sem rolagem de lado da página e sem texto cortado no menu.
- A 390×664, com aviso de câmera e horários de 1 hora e de 1h30, às 8h20, 17h40, 19h20 e 21h30: nas quadras à vista, o nome de quem joga agora e o do próximo horário aparecem sem rolar para baixo. Os blocos começam até 460 px do topo.
- Quadra com câmera e sem botão ativo: nenhum alerta vermelho, em nenhuma tela.
- Sem JavaScript: trocar dia, período e quadra, buscar, cancelar com motivo, bloquear um e vários, desbloquear.
- Só com o teclado: tudo é alcançável, o foco aparece, Esc fecha a barra e o painel lateral e devolve o foco.
- Num celular de verdade: com o teclado aberto, o campo de motivo e o botão de confirmar continuam à vista.
- Arena com 1, 3 e 10 quadras, com horários de 30, 60 e 90 minutos no mesmo dia: nenhum bloco se sobrepõe nem fica menor que o mínimo de toque.
- Horário tomado por um jogador enquanto estava escolhido: o bloqueio dos outros acontece e o aviso diz quantos foram pulados.
- Na impressão da Arena sai só a folha do QR.
- `/`, `/a/<arena>`, `/minhas-reservas` e `/admin` continuam iguais, conferidos antes e depois.
