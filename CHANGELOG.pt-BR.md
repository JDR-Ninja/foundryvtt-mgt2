# Changelog — MGT2

[Français](CHANGELOG.fr.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md)

> A interface está completa em português. O vocabulário Traveller segue as traduções comunitárias da
> Mongoose onde elas nomeiam um termo; os títulos dos livros e os nomes de traços permanecem em
> inglês, à falta de uma edição brasileira que os nomeie.

---

## [0.2.19]

**Verificado no Foundry VTT 14.371.**

### Novidades

* **Inventário dos PNJ**: a ficha de PNJ ganha uma aba *Inventário* para o equipamento que não serve em
  combate: equipamento, consumíveis, computadores e seus programas, aumentos, contêineres e seu conteúdo.
* **Saque**: o árbitro abre uma janela de saque pelas ferramentas de token, pela ficha de um PNJ ou pelo
  diretório de atores, solta nela os corpos e os Viajantes que dividem, e então atribui cada objeto ou
  deixa os jogadores escolherem por um cartão de chat. Um objeto em disputa é decidido pelo árbitro ou
  por 2D; os créditos são divididos; o que ninguém pega fica no corpo ou vai para uma reserva. Uma só
  validação move tudo, e uma divisão interrompida pode ser concluída ou interrompida.
* **Perícias**: o bloco Perícias é editado linha a linha: um nível digitado no lugar, uma perícia
  adicionada ou removida sem sair da ficha.
* **Grupos de perícias**: um novo item *Skill group* lista perícias com seus níveis. Solto em um
  Viajante, um PNJ ou um robô, eleva cada perícia pelo menos ao seu nível (dentro dos tetos de criação
  durante a criação) e diz o que adicionou, o que já existia e o que limitou. Um PNJ pode preencher suas
  perícias a partir de um grupo, e o pacote que fecha a criação pode ser escolhido a partir de um.
* **Visões de perícias**: o bloco Perícias mostra as possuídas, todas (as não possuídas em cinza, roladas
  sem perícia) ou as de combate (as marcadas para o combate); uma opção passa a ficha para a visão de
  combate enquanto o personagem está no combate ativo.
* **Nomes das perícias**: cada perícia e especialidade tem um nome em cada um dos quatro idiomas; uma
  perícia digitada ou importada em qualquer um deles é reconhecida e mostrada no seu.

### Correções

* **Computadores trancados**: um jogador não vê mais um computador trancado nem seus programas na ficha
  de um Viajante ou de um PNJ, nem seu nome na lista de computadores de um programa.
* **Programas**: um programa cujo computador está guardado em um contêiner aparece sob esse computador.
* **Carga**: uma criatura, ou um PNJ sem FOR e sem RES, nunca fica sobrecarregado.
* **Fichas de PNJ**: só quem pode editar a ficha pode arrastar suas linhas.
* **Janela de rolagem**: um modificador ligado à distância (uma mira laser montada, os traços de
  distância) não fica mais marcado em qualquer distância, uma regressão da 0.2.18.
* **Rolagens sem perícia**: mantêm o nome da perícia: Medicina sem perícia dá primeiros socorros, Corpo a
  Corpo sem perícia permite agarrar.
* **Criação**: uma escolha de pacote no nível 1 pede sua especialidade; uma escolha que elevou uma
  perícia já possuída não volta mais à reserva ao fim da criação.
* **Veículos**: recusam uma perícia simples; as fichas de Viajante, PNJ e robô avisam quando se solta um
  tipo de item que elas não aceitam.

## [0.2.18]

**Verificado no Foundry VTT 14.371.**

### Correções

* **Traços**: um traço escolhido na lista chega como um traço real, com seus parâmetros a preencher.
  Escolhido pelo nome traduzido ou sem o seu valor, era salvo como texto simples e não dava nem tamanho
  nem armadura.
* **Fichas de PNJ e de criatura**: os editores de Biografia e Notas têm altura suficiente para
  escrever, podem ser esticados e mostram todo o texto na leitura.
* **Criaturas**: mudar um PNJ para Criatura agora desvincula o seu token, então cada animal no mapa tem
  os próprios Pontos de Vida; o **+** do bloco Ataques cria um ataque natural; o Veneno ou a Doença da
  própria criatura acompanham os seus ataques naturais; um traço digitado duas vezes, ou Pequeno contra
  Grande, substitui o que já estava e avisa; a dificuldade de um veneno aparece no seu idioma, com o seu
  alvo.
* **Criaturas digitadas à mão**: a dificuldade de um veneno ou doença digitada no seu idioma agora
  chega à vítima com essa dificuldade, em vez de Média; uma linha de Traços inteira colada de um perfil
  vira um traço cada; um traço digitado sem os seus valores opcionais (a pontuação condicional de
  Armadura, o Efeito de um veneno) ainda os oferece para preencher; uma criatura nova tem Atletismo 0 e
  Sobrevivência 0, e o seu ataque natural usa a sua perícia Corpo a Corpo.
* **Ataques contra uma criatura, um robô ou um veículo marcado**: com um único token marcado, a
  rolagem de ataque conta o seu tamanho: Small ou Large de uma criatura e o Tamanho de um robô
  contra ataques à distância, o bônus de tamanho de um veículo contra qualquer ataque.
* **Criaturas voadoras**: a velocidade de voo e o traço Flyer são agora um só valor; escolher uma
  faixa escreve o traço, e digitar o traço muda a faixa.
* **Correções menores**: o **+** do bloco Ataques chama o novo item de *Ataque*; os intervalos em
  espanhol e português (*1D horas*) são lidos; *Armor* é o traço Armour; uma especialização cai para o
  nível 0; o teto de criação ignora os aumentos; o painel de espécie lista só os modificadores do seu
  sexo.
* **Criaturas atordoadas**: não morrem mais. O dano de atordoamento incapacita um animal na metade
  de seus Pontos de Vida e nunca conta para Inconsciente ou Morto.
* **Ataques com arma**: uma arma que não nomeia característica agora rola DES à distância, e a melhor
  entre FOR e DES no corpo a corpo, onde não rolava nenhuma.
* **Traços**: o texto digitado após um traço (`Poison (…), Camouflaged`, `Armour (+1), faz ninho nos
  juncos`) é mantido, como outro traço ou como nota, em vez de perdido.
* **Criaturas**: uma criatura que volta a ser pessoa perde o Atletismo 0 e a Sobrevivência 0 que
  recebeu, salvo se aumentados; a rolagem de reação de um Perseguidor conta seu grupo contra os tokens
  visados, e ataca se os superar em número.
* **Ficha de Traveller**: uma reanimação ou um nocaute termina quando o ferimento sara; um dia de
  descanso só fere sob cirurgia; um teste de Medicina falho não dá primeiros socorros, e Medicina abre
  em EDU; uma dose clicada duas vezes é tomada uma vez; apagar uma bolsa pela sua linha a esvazia; uma
  armadura guardada numa bolsa não é vestida.
* **Combate**: Pedir Iniciativa registra cada resposta no rastreador, com emboscada e Táticas; uma
  emboscada dura uma rodada e o MD de uma Reação um turno; Aparar usa a melhor perícia de Combate corpo
  a corpo; um lado mantém um só detentor de Táticas; um combatente marcado como derrotado mantém sua
  caveira.
* **Janela de rolagem**: abre com a visibilidade do chat; Enter rola; um MD digitado como fórmula
  (1d6) aparece como digitado; um cartão de dano privado continua privado e se aplica uma vez.
* **Veículos**: cada token de veículo tem sua própria face; uma arma Destrutiva não recebe a blindagem
  de NT; um acerto iônico se aplica; os acertos críticos são anunciados ao mestre, no máximo um por
  décimo do Casco.
* **Naves e veículos**: um acerto de Efeito 6+ que a blindagem detém não causa dano nem crítico (o
  ponto mínimo é do combate pessoal); o software de uma nave só conta o que seu computador iniciou,
  assim que inicia algo, e nunca um programa acima do NT do casco; um crítico no Casco causa seus dados,
  ignorando a blindagem, e seu cartão nomeia o efeito.
* **Combate espacial**: Rolar todos e Reiniciar alcançam as naves; a Iniciativa lê a melhor perícia de
  Pilotar do piloto, ou MD−3; um Efeito de Tática digitado após a rolagem ainda conta; um tripulante
  mantém seu posto quando a tripulação é reordenada; uma nave adicionada duas vezes é avisada.
* **Batalhas de frotas**: cada arma de uma torreta conta em sua bateria, e um esquadrão dispara
  conforme seu efetivo; o Casco de um esquadrão é o do caça vezes o número, sem divisão; o dano cai no
  número de frota exato; uma bateria em 0 não dispara, e as opções méson e PB se desmarcam após um
  disparo; o crítico de superioridade exige dano; um crítico no Casco mostra a Gravidade × 1D % do Casco a aplicar.
* **Demo**: o laser de torreta não é mais Inteligente, então dispara direto e não como um míssil.
* **Fichas de código**: a última ficha de uma fileira de traços ou opções não fica mais 4 px mais alta
  que as vizinhas.

### Novidades

* **Combate espacial**: um jogador rola a Iniciativa da sua nave e o rastreador a acompanha; um artilheiro
  recebe os MD de faixa de alcance e de tamanho do alvo e não dispara além do alcance; uma salva atinge
  uma vez; um míssil pode causar crítico numa nave de mais de 2.000 toneladas; um destroço não atrasa
  mais sua frota.
* **Combate espacial, a rolagem do artilheiro**: a Evasão do alvo se aplica, com o travamento de
  sensores, o disparo mirado e a ação evasiva do alvo oferecidos (uma esquiva gasta seu Impulso, pelo
  mestre para um jogador); uma salva soma Solução de lançamento e a Evasão do alvo; uma arma desativada
  ou destruída (um novo estado em cada montagem) não dispara; um míssil é lançado em salva; uma torreta
  mista pergunta qual arma dispara; a falta de Energia é avisada. A Liderança do capitão vale só para a
  Iniciativa da próxima rodada.
* **Pacotes Especialista**: um Pacote Especialista nomeia sua perícia (o campo *Perícia imitada*).
  Carregado em um computador com Interface inteligente, ou em um wafer jack, dá MD+1 a quem tem a
  perícia; com Intelecto, permite a quem não a tem rolá-la na Largura de banda -1. Só os testes de INT e
  EDU se beneficiam, até a dificuldade máxima do pacote (Difícil para Especialista/1, Muito difícil para
  Especialista/2, Formidável para Especialista/3). Um pedido do árbitro por uma perícia que o Viajante não
  tem usa o pacote.
* **Atalhos da ficha de criatura**: um PNJ em branco abre no modo de edição; um botão ao lado do tamanho
  sugerido o aplica; um lápis em Armadura adiciona o traço Armadura e põe o cursor no seu valor; o campo
  de Pontos de Vida diz *Pontos de Vida máx.*; um clique em qualquer parte de um editor de Biografia ou
  Notas fechado o abre.
* **Estilos visuais**: uma nova configuração *Estilo*, própria de cada cliente, veste as fichas, as
  janelas e os cartões do chat com um de três relevos ao lado do estilo padrão: **Palimpsesto** empilha
  placas recortadas sobre sombras duras, **Quilha** ergue suas teclas e afunda seus poços, **Aurora**
  fosqueia seus painéis sobre um brilho lento. **Velino**, o estilo padrão, é a ficha como ela era: nada
  muda até você escolher. Um estilo nunca muda uma cor, então combina com cada paleta, destaque e fundo.
* **Os estilos em movimento**: sob os três estilos, uma janela abre e fecha com seu próprio gesto, uma
  aba que se abre recebe um breve sinal, e uma ficha rolada sombreia sua barra de abas. Um medidor
  desliza até seu novo valor; uma característica que muda move seu bloco e seu número conta até o novo,
  assim como o Casco, o combustível e a carga de uma nave; o total e o Efeito de uma nova rolagem pousam
  no cartão. Quilha acende um ponto enquanto uma ficha está no modo de edição. O brilho de Aurora fica
  âmbar quando uma característica ou o Casco cai à metade, e vermelho a um quarto; seus ciclos descansam
  nas janelas atrás da que está à frente.
* **Movimento reduzido e máquinas lentas**: a configuração *Movimento reduzido* mantém o relevo de um
  estilo e remove seu movimento, assim como o pedido do sistema operacional. Aurora recorre por conta
  própria a painéis opacos sem ciclos quando o modo de desempenho do Foundry é baixo, ou quando o cliente
  não sustenta sua taxa de quadros.

## [0.2.17]

**Verificado no Foundry VTT 14.371.**

### Novidades

* **Armas de veículo**: a Energia também pode ser indicada na escala de veículo, com sua fonte
  (veículo motorizado ou fissão/fusão). A ficha a mostra como o Vehicle Handbook: P, F ou F8.

## [0.2.16]

**Verificado no Foundry VTT 14.370.**

### Novidades

* **Pesos**: uma massa de 1000 kg ou mais aparece em toneladas nas fichas de item, no inventário e
  nas reservas, como o Central Supply Catalogue imprime a artilharia e as armas de veículo.
  Continua sendo digitada em kg.

### Correções

* **Os pesos** mantêm duas casas decimais: um item de 0,25 kg era salvo como 0,3 kg.

## [0.2.15]

**Verificado no Foundry VTT 14.370.**

### ⚠ Mudanças incompatíveis

* **A perícia exigida de uma armadura passa a ser uma lista**: no primeiro carregamento, a migração
  converte as armaduras do mundo, dos personagens, dos compêndios do mundo e dos tokens não
  vinculados. Um efeito ativo que alterava a antiga perícia exigida é apontado no console e não faz
  mais nada.

### Novidades

* **Armaduras**: várias perícias podem habilitar o usuário, e conta a melhor que ele possui; o traje
  VDO aceita duas (CSC p.114).
* **Armaduras**: *Soma-se ao MD-3*, para uma armadura cujos níveis que faltam somam-se ao MD-3 de
  leigo em vez de o substituir, como os do traje VDO (MD-5 sem nenhuma das duas).
* **Níveis tecnológicos**: a lista vai até NT24. Um valor que não está na lista continua exibido e
  não é mais sobrescrito ao salvar.

## [0.2.14]

**Verificado no Foundry VTT 14.370.**

### ⚠ Mudanças incompatíveis

* **A perícia de um aprimoramento passa a ser uma linha de *Modificadores***: no primeiro
  carregamento, a migração converte os aprimoramentos do mundo, dos personagens, dos compêndios do
  mundo e dos tokens não vinculados. Um efeito ativo que alterava a antiga perícia é apontado no
  console e não faz mais nada.

### Novidades

* **Equipamento**: um bloco *Modificadores* nos aprimoramentos, equipamentos, kits de ferramentas,
  bugigangas e roupas. Cada linha dá um MD a perícias, a qualquer teste, à Iniciativa ou a uma
  característica, com uma condição opcional; conta enquanto o item está equipado e ao rolar a partir
  do item.
* **Equipamento**: a barra de rolagem na ficha de um equipamento, kit de ferramentas, bugiganga ou
  roupa.
* **Aprimoramentos**: os limites por perícia se aplicam linha a linha (CSC p.61).

### Correções

* **Naves**: um posto da tripulação pode ser removido pela ficha no modo de edição, e seu menu ocupa
  o espaço disponível (#11).

## [0.2.13]

**Verificado no Foundry VTT 14.370.**

### ⚠ Mudanças incompatíveis

* **A quantidade de uma munição conta carregadores de reserva**: *Recarregar* gasta um. Uma
  quantidade digitada em balas agora se lê em carregadores.

### Novidades

* **Criação**: a relação *Conexão*, anotada na ficha de cada Viajante ligado.
* **Finanças**: *Cobrar os itens soltos sobre um Viajante*, um ajuste desativado por padrão.
* **Regra da casa**: *Pontos de Vida para os Viajantes*, desativada por padrão.
* **Espécies**: os traços que mudam uma rolagem aparecem na janela de rolagem; o Metabolismo rápido
  ou lento conta para a Iniciativa.
* **Armas**: acessórios montados (mira telescópica, mira a laser, bipé…); a mira a laser dá MD+1 a
  menos de 50 m (CSC p.176).
* **Armas**: uma arma secundária montada em outra (lança-granadas, Intruder…).
* **Armas psiônicas**: o MD de PSI no dano e o gasto de pontos; High Yield, Very High Yield e
  Intense Focus nas armas de nave.
* **Veículos**: um artilheiro por montagem, e as seteiras.
* **Naves**: remendar ou reparar uma localização danificada, com peças de reposição.

### Correções

* Apagar um contêiner de um personagem não se repete mais em cada cliente conectado.

## [0.2.12]

**Verificado no Foundry VTT 14.370.**

**Uma renovação visual de todo o sistema, cartões do chat que aplicam o dano, e os papéis de uma
nave enfim gerenciáveis pela sua ficha**
([#9](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/9)). Os cartões de rolagem, as fichas de
cada ator e de cada item e a janela de rolagem foram redesenhados. A criação faz a rolagem de
perícia do período na ordem do livro, os aprimoramentos seguem os limites do Central Supply
Catalogue, e duas regras do Traveller Companion viram opções.

### ⚠ Mudanças incompatíveis

* **A rolagem de perícia do período vem antes da Sobrevivência** (Core p.18), no lugar do
  treinamento básico, e não mais depois do Avanço. Uma rolagem ganha mais tarde no período, por uma
  promoção ou uma linha de evento, devolve o cursor à etapa de perícia até que seja feita. Uma
  criação em andamento continua na nova ordem.
* **Um ataque que erra não oferece mais rolagem de dano** (Core p.74, p.77), venha de um personagem
  ou de uma montagem de nave. Uma arma **Blast** a mantém, sem Efeito somado, para a granada deixada
  ao árbitro e para a dispersão: uma interpretação. Com a regra *Reveses de combate*, dois 1 que
  chegam a 8+ continuam falhando e também não oferecem nada (Companion p.53).
* **Os aprimoramentos seguem os limites do Central Supply Catalogue**, que substituem o do Core: um
  aprimoramento por perícia e três perícias no máximo (CSC p.61), um único aprimoramento por
  característica física (p.53), e uma Subdermal Armour não se acumula com outra (p.54). O
  aprimoramento superado continua instalado, não dá nada, e o inventário o nomeia. Um aprimoramento
  que aumenta várias características, como o Muscular Bridging, soma-se ao lado: uma interpretação.
  **Um Viajante que acumulava dois aprimoramentos da mesma perícia perde o MD do mais fraco.**
* **Um recipiente trancado esconde tudo o que contém, em qualquer profundidade.** Uma bolsa
  guardada num baú trancado não é mais visível para um jogador, nem em *(todos)*, nem no seletor, nem
  na própria ficha, e nada pode ser guardado nela, nem arrastando nem pelo menu de armazenamento da
  ficha de um item. O árbitro vê e faz tudo, como antes.

### Cartões do chat

* **Um cartão de teste se lê num relance**: a dificuldade por extenso acima do seu alvo, cada dado
  como ficha, o dado descartado por uma Vantagem ou Desvantagem riscado, o Efeito na sua escala de
  seis faixas (Core p.61), e cada MD pelo nome. A Vantagem e a Desvantagem são um selo ▲ ou ▼. Um
  cartão publicado não mostra mais chance de sucesso: a rolagem já foi feita. O detalhe dos dados
  abre sob o resultado sem rolar o chat.
* **O chat segue a configuração *Claro ou escuro*.** Em *Claro* ou *Escuro* os cartões seguem a
  paleta das fichas; por padrão o chat fica claro, como o do Foundry.
* **Os cartões antigos se recolhem**, conforme a nova configuração de cliente *Recolher os cartões
  antigos*: *Nunca*, *Após cinco minutos* (padrão) ou *Sempre*. Um cartão recolhido mantém o
  cabeçalho e o Efeito, ou o total de dano; um clique no cabeçalho o abre.
* **Um ataque registra seus alvos.** Os tokens marcados como alvo na rolagem entram numa bandeja
  *Alvos*, com a distância, e passam ao cartão de dano. O carregador se lê num medidor, e o botão de
  dano nomeia a rolagem, *Dano 4D +6*.
* **Um cartão de dano aplica o dano.** Sua bandeja *Aplicação* lista os alvos do ataque, ou os
  tokens selecionados, e acompanha o canvas ao vivo. Cada linha dá a leitura escolhida (◆ quando um
  traço do defensor a escolhe), a Proteção encontrada, a PA descontada, e o que o dano fará: um
  ferimento, um atordoamento, o desligamento iônico de um robô, a descarga iônica de uma nave, a
  eletrônica perturbada de um veículo, ou nada contra uma imunidade. Um veículo escolhe a sua face na
  própria linha. Um botão por linha, e *Aplicar aos 3*; os tokens não vinculados de um mesmo ator se
  agrupam em *3× Nome*. O árbitro vê todos os números, um jogador só os dos seus próprios tokens. Uma
  linha aplicada fica marcada *Aplicado* para todos. Não há como desfazer.
* **As três leituras de dano não descem mais abaixo de zero**, quando um MD de FOR negativo as levava
  até lá.
* **O pedido de rolagem** mostra um retrato por linha, *Você* na sua, uma barra de progresso e o
  motivo do pedido. **O cartão de um lote comercial** mostra suas toneladas e seus preços, reproduz a
  rolagem de preço, e um medidor do porão marca um excesso.
* **Qualquer cartão do sistema pode abrir na própria janela**, pelo menu de contexto da mensagem. As
  mensagens publicadas antes desta versão não o oferecem.

### Fichas

* **As fichas do Viajante e do PNJ** mostram os estados como pílulas, as armas como cartões de
  ataque, os níveis de perícia como pontos, e recolhem os blocos vazios.
* **Cada traço traz uma linha que diz o que ele faz**, *AP 3: ignora 3 da Proteção do alvo*, nas
  fichas de item e nas do Viajante, do PNJ, do robô e do veículo, no modo de jogo. O texto é do
  sistema, não dos livros.
* **O robô** cabe em duas abas; o trilho mostra seus três orçamentos (espaços, opções sem espaço,
  Largura de banda), e seus limiares de dano aparecem sob o cabeçalho como os de uma criatura. O
  bloco Opções só aparece no modo de edição.
* **A nave** mantém um cabeçalho de oito números, o casco como barra de reserva, uma linha por
  orçamento e suas montagens como cartões de ataque. **O veículo** faz o mesmo, cada número do seu
  cabeçalho se edita na própria casa, e suas localizações intactas se recolhem.
* **O mundo** amplia e comenta seu perfil, mostra os serviços do seu porto espacial como placas e
  seus códigos comerciais como fichas. **O esconderijo** mostra a tranca como pílula e os acessos
  como uma escada, cada nível com o que concede.
* **Cada ficha de item** abre com a sua linha impressa e seus números-chave, conta as suas abas e lê
  os seus medidores. Uma carreira põe suas tabelas e seus eventos em abas próprias, a qualificação
  como um cartão. Um aprimoramento mostra o que aplica. Um programa mostra seu efeito, sua Largura
  de banda e o computador que o hospeda. Uma droga mostra seu ciclo, e só uma pessoa pode tomar uma
  dose. Uma munição mostra suas placas e as armas em que está carregada. Um papel de tripulação
  agrupa suas ações por etapa da rodada (Core p.164).
* **A janela de rolagem** mostra a chance de sucesso como um anel e uma barra, e os modificadores de
  situação como pílulas.
* **Um editor de texto fechado mostra o texto formatado.**

### Criação

* **Escolher uma tabela de perícias é uma grade**, uma coluna por tabela como no livro. Uma tabela
  fechada pela sua característica ou pela comissão continua visível, em cinza com o motivo, e uma
  casa mostra o nível já possuído.
* **Uma escolha de perícia num nível impresso esconde o que não pode subir** (Core p.18): o
  treinamento básico de uma segunda carreira não oferece mais uma perícia já possuída em 0, e uma
  perícia no nível 0 não cria mais *Engineer 0* ao lado de *Engineer (j-drive) 1*.
* **Uma etapa sem nada a fazer fica em cinza com o motivo**, e o cursor a pula: a comissão de uma
  carreira que não a imprime, o envelhecimento que ainda não chegou.
* **Uma rolagem numa tabela mostra a linha obtida**, no seu cartão e acima da escolha que ela pede.
  Num cliente francês a linha se lê em francês quando o compêndio da carreira a traduz, e uma tabela
  nomeada em inglês é encontrada pelo nome traduzido.
* **O árbitro pode reabrir uma qualificação recusada** pela seta da etapa, tanto para uma escola
  quanto para uma carreira.
* **Tudo o que uma rolagem de Benefícios aplica entra na coluna *Tomado*** da tela de encerramento,
  não só o dinheiro e os benefícios: um Aliado, uma característica, uma perícia.
* **A célula de um período não diz mais a mesma coisa duas vezes**, e a faixa de etapas e a tela de
  encerramento foram redesenhadas.

### Equipamento e robôs

* **Uma munição pode mudar o alcance e o custo do carregador da sua arma** (CSC p.179): um alcance
  próprio, uma porcentagem ou um múltiplo do custo do carregador, arredondados para baixo
  (Core p.6). A granada de 40 mm do Advanced Combat Rifle alcança 250 m (Core p.126). As fichas, a
  janela de rolagem e as faixas de alcance leem a arma carregada. Uma arma corpo a corpo e uma arma
  de nave mantêm o seu alcance.
* **A lista de armas mostra o dano e os traços da munição carregada**, e a de um veículo o Scope que
  o seu controle de tiro concede (Vehicle Handbook 2026 p.104).
* **O Agility Enhancement de um robô soma seus metros à velocidade** (Robot Handbook p.22), sem
  custo de autonomia.
* **Um recipiente trancado mostra a um jogador o texto do árbitro** no lugar do conteúdo, e a sua
  massa continua contando.

### Naves

* **Os papéis de posto de uma nave se gerenciam pela sua ficha**
  ([#9](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/9)). No modo de edição, o bloco
  Tripulação ganha uma dobra *Papéis de posto*: cada papel a bordo, sua posição de tripulação, seu
  departamento e quantos postos o usam, com *Novo papel*, abrir e remover. Remover um papel esvazia
  os postos que o usavam, e avisa.
* **Dois papéis com o mesmo nome são numerados**, *Piloto (1)*, *Piloto (2)*, no menu do posto e na
  dobra.
* **Um papel solto lembra a sua origem**, e *Atualizar a partir de sua origem* o renova sem separá-lo
  dos seus postos.
* **Um papel solto sobre uma linha de tripulação é atribuído a esse posto**, reaproveitando a cópia
  da mesma origem que já está a bordo.

### Regras do Traveller Companion

Onde o Companion reimprime uma regra do Core de outra forma, ele prevalece, e cada uma dessas
regras vira uma opção, ligada num mundo novo e desligada num mundo atualizado, que mantém assim a
regra do Core até que o árbitro a ligue.

* ***MD de característica acima de 15*** (Companion p.4): +4 de 18 a 20, +5 de 21 a 23, e +1 a mais
  para cada 3 adicionais. O Core para em +3.
* ***Combustível refinado num porto espacial classe C*** (Companion p.133): a ficha do mundo mostra
  *Refinado e não refinado* e os dois preços, e a tela de viagem ganha uma escolha *Combustível
  embarcado*, refinado a Cr500 ou não refinado a Cr100, que decide o MD−2 do salto.

### Correções

* **A pílula de REP de um contrato não entrega mais o limiar de reputação oculto do cliente.**
* **Uma pessoa solta sobre uma linha de montagem, tela ou baia** não entra mais no posto de
  tripulação de mesmo índice.
* **As barras de orçamento das fichas com trilho voltam a se encher.**
* **O traço Slow Loader conta ações, não rodadas** (Field Catalogue p.8); uma arma existente é
  corrigida ao carregar.
* **O estilo das condições de um contrato** não vaza mais para a janela de rolagem.
* **Uma palavra numa linha de estatísticas** se lê no tamanho de uma palavra, não mais no de um
  número.

---

## [0.2.11]

**Verificado no Foundry VTT 14.370.**

**Uma armadura mecanizada que deixa quem a veste mais forte sem deixá-lo mais resistente, e Efeitos
Ativos que vão mais longe** ([#8](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/8)). A battle
dress aumenta a FOR e a DES para os testes, o dano corpo a corpo, a Iniciativa e a carga, enquanto o
dano continua sendo aplicado sobre as características próprias de quem a veste (Core p.102).

### Armadura mecanizada

* **Uma armadura pode aumentar a FOR e a DES** (Core p.102, CSC p.35–39). No modo de edição, a sua
  ficha recebe um bônus e um mínimo para cada uma. Enquanto a armadura está equipada, o valor
  aumentado é o usado nos testes, no dano corpo a corpo, na Iniciativa e na carga; o dano e a cura
  continuam usando o de quem a veste. A característica mantém o valor e o medidor de quem a veste, e
  mostra ao lado o valor aumentado, com uma dica que nomeia a armadura. Os bônus de várias armaduras
  equipadas se somam.
* **Um mínimo só pode subir um valor**: o FOR+1 *até um mínimo de seis* do exoesqueleto (CSC p.36)
  leva uma FOR de 4 a 6, e uma FOR de 8 a 9.
* **Um multiplicador de carga**, *Carga ×*: o exoesqueleto triplica os limites de carga e a sua
  versão melhorada os quadruplica (CSC p.36), a battle dress Logistics os multiplica por 6 (CSC
  p.40). O limite é calculado sobre a FOR aumentada, e duas estruturas equipadas juntas não se
  multiplicam: vale a maior.
* **Uma armadura mecanizada pode ser desligada.** Nas fichas do Viajante, do NPC e do robô, um raio
  ao lado do escudo de uma armadura equipada marcada *Mecanizada* a deixa *Inativa* (CSC p.35): ela
  pesa um quarto da sua massa, como uma armadura equipada, perde todo bônus, mínimo e multiplicador,
  e dobra cada penalidade. Ligada, ela não pesa nada, como antes. Perder o bônus de DES além do de
  FOR, e o quarto da massa, são duas interpretações: o livro só nomeia o bônus de FOR, e só diz que a
  massa atrapalha quem a veste.
* **Uma armadura pode somar metade da PSI de quem a veste à sua Proteção**, arredondada para baixo
  ou para cima conforme a armadura (CSC p.33, p.40). Ela lê os pontos de PSI restantes, então a
  proteção diminui a cada poder usado: uma interpretação.
* **Se você seguiu a solução provisória dada em #8**, uma mudança Final em
  `system.characteristics.strength.dm` ou `dexterity.dm` que fazia as vezes do bônus da armadura,
  apague-a assim que a armadura tiver o seu próprio bônus, ou os dois se somarão.

### Efeitos Ativos

* **Um MD de perícia chega a um Viajante que não tem a perícia.** Um efeito em
  `system.modifiers.skills.<perícia>.effect`, como o MD−2 do Reflec em Furtividade, `stealth` (CSC
  p.18), era descartado quando o Viajante não tinha a perícia. Um pedido de rolagem que nomeia essa
  perícia agora o aplica à rolagem sem a perícia. Qualquer outra rolagem o mostra desmarcado, para
  quem rola marcar, porque a janela de rolagem não tem como saber a que perícia serve uma rolagem
  sem a perícia.
* **Um MD de perícia chega também às suas especialidades**: um efeito em `gun-combat` se aplica a
  todas as especialidades de Gun Combat, e um em `gun-combat-energy` só a essa especialidade.

### Correções

* **Os controles de efeito funcionam numa ficha aberta a partir de um compêndio.** Editar, apagar,
  ativar, suspender e encerrar uma dose não faziam nada num item de um compêndio; criar um efeito já
  funcionava.
* **Um MD numa perícia de duas palavras se marca em *outra especialidade*.** Um aprimoramento ou um
  efeito de Gun Combat ficava desmarcado quando quem rola escolhia *Gun Combat, outra
  especialidade*.

---

## [0.2.10]

**Verificado no Foundry VTT 14.370.**

**Uma armadura que protege mais contra um tipo de dano, e um equipamento que só age quando
equipado** ([#8](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/8)). A segunda Proteção que o
Central Supply Catalogue imprime, `+1 (+6 vs. lasers)`, agora se aplica ao dano, e a dos robôs
também.

### ⚠ Mudanças incompatíveis

* **Um item não equipado não aplica mais os seus Efeitos Ativos.** Uma armadura, uma arma ou um
  equipamento só transmite os seus efeitos ao Viajante se estiver equipado, e um aprimoramento só se
  estiver instalado: um acolchoamento guardado na mochila não custa mais MD de DES. Um item
  arrastado para uma ficha chega não equipado, como antes, e os seus efeitos esperam que ele seja
  equipado. Os efeitos de um talento, de uma espécie, de uma carreira ou de uma doença não mudam, e
  um item do mundo que não pertence a nenhum ator continua mostrando os seus efeitos ativos na sua
  própria ficha.
* **O segundo valor de um traço Armour se soma contra o seu tipo de dano** (Robot Handbook p.32).
  `Armour (+7, +10 vs. lasers)` protege com 17 contra um laser e com 7 contra o resto, como o Reflec
  de um robô, que se soma à sua blindagem. O traço só era exibido: os robôs impressos que o trazem
  agora sofrem 10 a menos de um laser. Num NPC criatura, o painel diz se o segundo valor se aplica;
  uma condição que não nomeia nenhum tipo, como `vs. psionics`, não se aplica.

### Armadura e dano

* **Uma armadura pode ter uma Proteção condicional** (CSC p.18). Em modo de edição, a sua ficha
  recebe um segundo valor e os tipos de dano que ele cobre. Contra um ataque de um desses tipos,
  esse valor **substitui** a Proteção da armadura: o Ablat, `+1 (+6 vs. lasers)`, detém 6 contra um
  laser e 1 contra o resto, e um Reflec usado por cima de outra armadura soma os seus 10 só contra
  os lasers. Um valor de 0 conta: o escudo de energia pessoal, `+12 (+0 vs. lasers)`, deixa passar
  os lasers (CSC p.13). Substituir em vez de somar é uma interpretação. A arma precisa trazer o seu
  tipo de dano. O desgaste do Ablat, −1 por tiro de laser, fica com o árbitro.
* **Dois tipos de dano a mais, Plasma e Energia**, para as armas e as armaduras (CSC p.18). Não há
  tipo psiônico: a proteção da Neural Sheath contra o psiônico não se aplica.
* **A ficha mostra a Proteção condicional** sob a Proteção da linha da armadura, "6 contra Laser",
  e, no cabeçalho do Viajante, do NPC e do robô, numa dica sobre a Armadura (a Blindagem no robô)
  que dá a Proteção contra cada tipo.

### Correções

* **Guardar um item com o botão da ficha o desequipa.** Ele continuava equipado na mochila, com a
  sua Proteção e os seus efeitos ainda contados. A lista de armazenamento da ficha de item e o
  arrastar e soltar para um contêiner já o desequipavam.
* **A aba Efeitos se atualiza quando um item é equipado ou desequipado**, sem esperar que a ficha
  inteira seja redesenhada.

---

## [0.2.9]

**Verificado no Foundry VTT 14.369.**

**Um guia do sistema, uma demonstração que vai até o fim da criação, e as naves, as frotas, os
veículos e os robôs postos de acordo com os seus livros.** Trinta páginas descrevem o sistema, e um
`?` na barra de título as abre na página da janela. Os compêndios de demonstração ganham cinco
carreiras, quatro tabelas compartilhadas, cinco Viajantes e uma Cena. Jogar esses Viajantes trouxe à
luz defeitos de criação, e escrever o guia os das naves, das frotas, das regiões e das fichas: o que
muda uma partida em andamento vem primeiro.

### ⚠ Mudanças incompatíveis

* **Uma crise de envelhecimento também faz falhar uma mudança de designação e recusa uma *Carreira
  oferecida*** (Core p.20, p.49). Numa carreira configurada como *Requalificar, mantendo a patente*,
  a mudança falha sem rolagem e sem escolha de designação, mesmo que *Automática se* dispense o
  Viajante da rolagem. Ele continua na sua designação, sem penalidade, e o registro do período diz
  por quê. *Livre, a cada período* não pede rolagem e continua permitido. Uma *Carreira oferecida*
  não dispensa mais da rolagem: a qualificação falha, a oferta continua devida e não é gasta, e uma
  entrada forçada ainda passa. Duas interpretações.
* **PSI reduzida a 0 pelo envelhecimento não é mais uma crise, e todas as capacidades psiônicas se
  perdem para sempre** (Aliens of Charted Space 1 p.275). O Viajante não arrisca mais a morte nem
  deve cuidados médicos, e os cuidados de outra crise não sobem a sua PSI. O teste de PSI, o
  treinamento, o aprendizado, os poderes e os talentos aprendidos como perícias são recusados; os
  talentos continuam na ficha, sem efeito. Uma concessão que subiria a PSI é recusada, e o
  envelhecimento não propõe mais uma PSI já em 0. **O livro imprime isso para os Viajantes zhodani,
  e o sistema aplica a todos os Viajantes**, porque não sabe quem é Zhodani: uma interpretação.
  **Uma carreira cuja Qualificação só lê PSI, como o Psion (Core p.236), fica fechada**: outra
  interpretação, porque o livro só fala das capacidades. Tudo isso se lê nas perdas registradas, de
  modo que um Viajante já criado cuja PSI envelheceu até 0 passa a essa regra a partir desta versão,
  mesmo que tenha pago os cuidados. Uma perda escrita antes do teste de PSI não bloqueia nada, e o
  teste a apaga.
* **Uma entrada automática não escapa mais da regra de não retorno** (Core p.18). Uma carreira
  *Automática*, ou cujo limiar *Automática se* o Viajante atinge, não pode ser retomada no período
  seguinte ao de tê-la deixado. O recrutamento, uma carreira imposta ou oferecida, uma carreira
  sempre aberta e uma mudança de designação continuam escapando dela.
* **Uma especialidade escrita só no nome de um item conta como a do campo** (Core p.58), para a
  concessão e para o teto de perícias. Uma concessão sem especialidade, *Electronics* 1, agora cria
  a sua própria linha ao lado de *Electronics (Comms)*, em vez de subi-la. Uma interpretação. **Um
  Viajante já duplicado não é corrigido.**
* **O vácuo e a temperatura agora só ferem Viajantes e NPCs** (Core p.82), **e o vácuo um robô
  biológico.** Uma região *Vácuo* ou *Temperatura* feria também o veículo, a espaçonave ou o robô
  que estava nela. Um robô agora segue sua própria regra (Robot Handbook p.34, veja *Regiões e
  perigos*). Uma região *Radiação* continua alcançando os robôs.
* **Um Motor de salto desabilitado ou destruído recusa o salto** (Core p.154), tanto na viagem
  quanto em um posto, e a tela de viagem desativa o botão. **Em um posto recusa também todo teste de
  Engenharia (motor-S), ação de reparo escrita com essa especialidade incluída**: uma interpretação.
  Uma ação de reparo escrita *Engineer* sem especialidade continua passando. Em um posto, essa
  especialidade só é lida pelo seu nome inglês ou francês, como `Engineer (j-drive)`.
* **A dispersão de uma frota agora produz seus efeitos** (High Guard p.122). Enquanto suas rodadas
  correm, ela suspende os reparos, o início de romper o combate, a divisão, o destacamento e a
  união, mas nem o fogo nem o Moral, e seu MD chega ao *MD ofensivo*. Depois de uma falha, um novo
  resultado espera que as duas rodadas tenham passado, e a divisão e o destacamento continuam
  fechados até uma dispersão bem-sucedida. Deixar o Moral aberto, reter a frota inteira e fechar a
  divisão depois de uma falha são três interpretações.
* **Os MD permanentes de quem rola (estados, armadura, aumentos, Efeitos Ativos) chegam também aos
  testes de posto, veículo, comércio e reanimação.** Um engenheiro fatigado rola mais baixo do que
  antes, sem que a sua ficha tenha mudado.

### Criação

* **Uma carreira desbloqueada continua desbloqueada depois de uma rolagem falhada** (Core p.17,
  p.46). A entrada *Carreira desbloqueada* é gasta ao entrar na carreira, não mais antes da rolagem
  de qualificação, e desaparece segundo a sua própria duração. Uma falha não faz mais perder a
  permissão do árbitro.
* **Uma carreira imposta que não é encontrada não trava mais o Viajante.** Uma *Carreira imposta*
  que nem o mundo nem um compêndio contêm, ou que não nomeia nenhuma onde não existe carreira de
  entrada forçada, é retirada, com um aviso e uma mensagem ao jogador e ao árbitro. Até agora todas
  as carreiras recusavam o Viajante, sem oferecer o recrutamento nem uma carreira sempre aberta.
* **Uma cadeia de subtabelas segue até dez tabelas**, para numa tabela já rolada, e diz isso num
  aviso e no registro do período. Antes ela parava em silêncio depois de dois saltos.
* **Uma *Carreira oferecida* não abre mais uma carreira *Só se entra quando enviado*** (Core p.52).
  O jogador é recusado; uma condenação, um recrutamento ou o árbitro continuam a abri-la.
* **Um rebaixamento para na patente mais baixa que a escala imprime, e nunca sobe uma patente.** Um
  oficial de patente 1 caía para uma patente 0 que a sua escala não tem. Nenhum livro prevê o caso:
  uma interpretação.
* **A linha de envelhecimento registra a idade do fim do período** (Core p.48): o quarto período
  envelhece aos 34, não mais aos 30. As linhas de lesão, cuidados e evento conservam a idade do
  início do período.
* **A criação escreve a idade do Viajante**: *Concluir* preenche o campo *Idade* se ele estiver
  vazio. Uma idade digitada à mão fica, e uma idade escrita pela criação é mantida em dia.
* ***Automática se* também dispensa da rolagem de mudança de designação** em *Requalificar, mantendo
  a patente*, porque essa rolagem repete a mesma linha de Qualificação. Uma interpretação.
* **Uma mudança de designação bem-sucedida, ou livre, escreve a sua linha no registro do período**,
  com as duas designações.

### Regiões e perigos

* **A exposição ao vácuo é contada por combate** (Core p.82). Um token que continuava numa região
  *Vácuo* guardava a rodada de um combate passado, e o dano cumulativo do combate seguinte ficava
  travado em 1D. A exposição volta a 1 em cada combate e sobe rodada a rodada.
* **A regra *Radiação* desativada corta de verdade a radiação.** Uma região não a rola mais, e
  nenhuma carta anuncia que uma armadura de 0 deteve a dose. Um robô ignorava a regra e agora a
  segue.
* **Dois perigos no mesmo instante não se apagam mais.** O segundo escrevia sobre o total lido antes
  do primeiro, e um ferimento se perdia: agora eles se aplicam um depois do outro.
* **Apagar um token exposto ao vácuo** não produz mais um erro no console.
* **Um robô no vácuo segue o Robot Handbook p.34.** Uma região *Vácuo* reduz sua autonomia à metade
  e anuncia um teste de falha a cada hora, a cada duas horas com proteção contra ambientes hostis, e
  nenhum com proteção contra o vácuo: o árbitro faz a rolagem, o sistema não a agenda. A ficha ganha
  *Robô biológico*, para um robô que sofre como o ser vivo em que se baseia, e *Vedação ao vácuo*,
  que prevalece sobre as linhas de opções: em branco, só os nomes ingleses impressos são lidos.
  Ajustar esse campo para *Vácuo* devolve na hora a autonomia a um robô que já está na região, e
  sair da região ou apagar sua Cena também a devolve. Um robô que já esteja na região ao atualizar
  só é reduzido na próxima entrada. Manter a meia autonomia sob proteção hostil é uma interpretação
  (p.32 e p.34).
* **Um NPC agora recebe sua dose de radiação** (Core p.79, p.81), e sua ficha ganha seus Rads e o
  estado de náusea. Uma criatura a recebe em seus Pontos de Vida, sem END (Core p.84).

### Naves, frotas e viagem

* **Um tiro de íons a partir de um posto não fere mais o casco através da armadura** (High Guard
  p.30). As características da arma agora acompanham o tiro até o dano, salva de mísseis incluída.
* **Um crítico de Motor de manobra pesa sobre os testes de pilotagem** (Core p.154, p.170), exceto a
  Iniciativa. **Um crítico de Motor de salto pesa sobre todo teste de Engenharia (motor-S)** (Core
  p.170, p.171), tanto na viagem quanto em um posto, e a tela de viagem o mostra. Em um posto, essas
  perícias só são lidas pelo nome inglês ou francês.
* **O cabeçalho de uma nave conta pessoas, não linhas de tripulação**: uma nave completa não aparece
  mais desfalcada.
* **As telas de defesa de uma nave** (*Amortecedor nuclear*, *Tela de méson*, *Globo preto*) **são
  ajustadas na ficha**, no bloco *Montagens e armas*, em modo de edição.
* **A ferramenta *Definir a faixa de alcance a partir de dois tokens* também posiciona uma nave que
  entrou por arrastar e soltar.**
* **A tela de frotas ganha *Dividir em uma nova frota* e *Unir a outra frota*** (High Guard p.122),
  e um primeiro casco pode ser solto em uma frota nova. A divisão não pede cadeia de tarefas,
  afastando-se do livro, que exige uma.
* **Unir uma frota pede confirmação**, porque o sistema não sabe quem é aliado. **O Moral pergunta
  qual frota se opõe** quando restam várias, por exemplo depois de uma divisão. Sem adversário, o
  *Terreno celeste* vale 0.
* **Um lote de carga ou correio sem prazo** não escreve mais "dia de campanha null", e continua
  dizendo que o pagamento é feito na entrega.
* **A dica da Zona Vermelha** agora diz o que o sistema aplica: o tráfego continua sendo rolado ali,
  com MD-4 para os passageiros e MD-6 para o frete, e fazer valer a proibição cabe ao árbitro (Core
  p.239-240, p.260).

### Fichas e testes

* **Uma criatura tem um campo para seus Pontos de Vida.**
* **Uma armadura em um NPC ou um robô é vista e vestida**: as duas fichas ganham sua linha.
* **Um MD personalizado digitado aparece nos termos do cartão**, com seu operador se tiver um.
* **Um Efeito Ativo escrito em `system.modifiers.skills.<slug>.effect` enfim chega ao teste dessa
  perícia.**
* **Veículos** (Vehicle Handbook 2026). *Limpar todos os críticos* cobre todos os locais e deixa a
  Estrutura, que tem seu próprio reparo (p.11). Um crítico de casco de Severidade 5 ou 6 divide a
  Estrutura, arredondada para cima (p.10), e o contador *Estrutura pela metade* se corrige à mão. O
  controle de tiro de uma montagem chega ao teste e dá à arma o traço *Scope* (p.101, p.104);
  prevalece sobre o da arma. Um veículo digitado à mão ganha seus campos *Estrutura* e *Conforto*.
* **O software e o cérebro de um robô** abrem e são apagados a partir de sua ficha.
* **Uma reserva diz que arrastar copia**: seus textos diziam "levado". Uma reserva trancada não diz
  mais a um jogador que suas linhas "nunca são enviadas". O contêiner criado a partir do inventário
  se chama *Novo contêiner* no idioma da interface.

### Guia

* **Chega o compêndio *MGT2 — Guia do sistema*** (`mgt2.guide`)**, em trinta páginas**: o que o
  sistema é e não é, a preparação de um mundo, um primeiro Viajante, uma primeira rolagem, um
  primeiro combate e uma primeira nave, depois cada ficha e cada tela, as regras opcionais, as
  configurações, as macros e a API, e o que o sistema não faz de propósito.
* **O guia só existe em inglês**, e é o inglês que aparece nos quatro idiomas. Um leitor lusófono
  também lê o inglês; só a tradução francesa está prevista.
* **Um `?` na barra de título abre o guia na página da janela**: nas fichas de Viajante, NPC,
  veículo, espaçonave, robô, mundo, reserva e item, e na criação, no combate espacial, na viagem, no
  Docket e na janela de rolagem. As batalhas entre frotas, o comércio e o explorador de compêndios
  não o trazem: as suas páginas se leem no compêndio. A configuração *Mostrar o botão do guia*,
  própria de cada navegador, o retira.

### Demonstração

* **Cinco Viajantes saídos do ciclo de criação** em *MGT2 — Atores de demonstração, anotados*, cada
  um a partir de um Ator em branco, com as suas notas: *Demo — Tamsin Reeve* (a escola de cadetes
  com honras, depois a patrulha), *Demo — Corvin Dray* (uma recusa, o recrutamento, um Revés e a
  conta do cirurgião), *Demo — Mirel Aston* (uma criação interrompida: uma vez importada, ela espera
  na tela de criação, no seu terceiro período), *Demo — Hesper Lund* (uma crise de envelhecimento
  paga, uma pensão e uma dívida) e *Demo — Joren Pask* (a universidade, uma mudança de designação,
  um contato, um rival e um aliado).
* **Uma Cena**, *Demo — Bellweather Roads*, num compêndio novo, *MGT2 — Cenas de demonstração,
  anotadas* (`mgt2.demo-scenes`): uma região *Vácuo* e uma região *Radiação* para atravessar com um
  token. A segunda age na entrada, a primeira no início de cada rodada de combate: sem combate, ela
  não faz nada a um Viajante.
* **Cinco carreiras e quatro tabelas compartilhadas** em *MGT2 — Itens de demonstração, anotados*,
  para que uma criação jogada só com o sistema tenha para onde ir depois de uma recusa, uma vez
  importados estes documentos para o mundo. Entre elas estão o recrutamento, a carreira sempre
  aberta, a entrada automática, a permissão do árbitro, a entrada forçada e a libertação, a Comissão
  e a mudança de designação. As carreiras são *Demo — Reach Guard*, *Demo — Fen Holders*, *Demo —
  Quay Hands*, *Demo — Pilots' Guild* e *Demo — Harbour Lock-up*.
* **Uma perícia de demonstração traz o seu nome real**: *Seafarer* e não mais *Demo — Seafarer*, no
  item e em cada referência. Uma carreira de demonstração sobe assim a perícia que o Viajante já
  tem, em vez de criar uma segunda.
* **Um documento de demonstração deixado no seu compêndio agora só responde ao seu nome.** Ele não
  se oferece mais sozinho depois de uma recusa, para uma entrada forçada sem nome, para "outra
  carreira", numa escolha livre de perícia nem na lista de um vale. Importado para o mundo, responde
  como qualquer outro documento.
* **Os valores da demonstração são todos inventados.** *Demo — Harbour Patrol*, *Demo — Harbour
  Cadet School*, *Demo — Engineer's Toolkit*, *Demo — Cargo Lot* e *Demo — Kestrel-class Courier*
  mudam de números, e o Kestrel enfim tem uma usina de energia à altura dos seus sistemas. Um
  documento já importado conserva os seus.

### Documentação

* **O diário de auditoria das regras** (`mgt2.docs`) **está agora inteiro em espanhol e em português
  (Brasil)**, com as duas listas de cada tela. **Nenhum leitor destes idiomas o revisou com os
  livros na mão**: os termos vêm dos arquivos de idioma e depois do vocabulário comunitário da
  Mongoose, o inglês fica onde nenhum dos dois nomeia o termo, e um termo ainda pode mudar.
* **O mesmo diário** acompanha esta versão: a crise de envelhecimento com a mudança de designação, a
  carreira oferecida e a PSI, a idade escrita pela criação, a dispersão das frotas e o robô no
  vácuo.

### Correções

* **A ficha não mostra mais chaves em bruto.** Uma perda escrita pela criação dava o nome interno da
  sua tabela, como `personalDevelopment`: agora ela se lê no idioma da interface, linhas já
  registradas incluídas, e uma nota digitada à mão fica como está. A nota de um contato convertido e
  a de uma despesa são escritas traduzidas; as já escritas não mudam.
* **A janela de perdas de uma lesão de criação fala de lesão**, não mais de envelhecimento.
* **Uma concessão encontra a perícia que se tem, com a sua especialidade em maiúsculas ou em
  minúsculas**: *Electronics (comms)* sobe *Electronics (Comms)* em vez de criar uma segunda.
* **Uma arma ou um poder cuja perícia vinculada está escrita pelo nome** abre a janela de rolagem
  nessa perícia, não mais em *Sem proficiência*.
* **Uma linha de perda cobrada do Viajante**, cuidados de uma crise de envelhecimento incluídos,
  **vai também para as suas notas financeiras.**
* **Em inglês, a relação *Ally* se escrevia *Allie*.**
* **Para as macros**: `TravellerActorSheet.checkModifiers` passa a ser
  `RollPromptHelper.checkModifiers`.

---

## [0.2.8]

**Verificado no Foundry VTT 14.369.**

### Rolagens, cartas e pedidos

* **Outra especialidade da perícia é rolada a +0** (Core p.58). Um Viajante que só tem Pilot
  (spacecraft) 1 não está mais sem proficiência para pilotar uma nave pequena: em Pilot (small craft)
  ele rola a +0, sem o MD-3. Uma perícia digitada sem especialidade, como «Pilot» 2, conta no seu
  nível. Só um Viajante que não tem a perícia de forma alguma continua sem proficiência. As rolagens
  de criação, a perícia que uma armadura exige, os aprimoramentos e o treinamento leem esse mesmo
  nível.
* **A janela de rolagem oferece *Pilot, outra especialidade* a +0**, para cada perícia que o Viajante
  só tem em especialidades, depois das suas próprias perícias.
* **O posto de uma nave, o Docket e a carta *Pedido de rolagem* partem dessa entrada**, em vez de *Sem
  proficiência*, quando o Viajante não tem a especialidade pedida. O Docket então resolve o pedido
  para esse Viajante em vez de deixá-lo sem resolução, e a carta mostra *Pilot, outra especialidade
  0*. Com um link `@Request` quem escolhe continua sendo o jogador, e a entrada está na lista.

### Correções

* **Uma especialidade digitada no campo *Especialidade*, e não no nome da perícia, é reconhecida em
  toda parte** (Core p.58). Um item «Pilot» cujo campo diz *spacecraft* é Pilot (spacecraft) para as
  rolagens de criação, a regra de conexões, o treinamento, Esquivar, os postos de uma nave, o Docket,
  os links `@Request`, os aprimoramentos e a armadura. Até agora só a sua exibição e as concessões de
  criação liam esse campo; em todo o resto, uma rolagem de Pilot (spacecraft) não encontrava a
  perícia.

---

## [0.2.7]

**Verificado no Foundry VTT 14.369.**

**A criação, relida pela terceira vez a partir das linhas que os livros imprimem.** Uma nova auditoria
partiu das tabelas de Eventos e de Reveses dos livros, e não do código. Ela encontrou um período que
não se fechava depois de uma expulsão, uma dezena de outros defeitos, e mais de uma centena de linhas
que o formulário de carreira não conseguia registrar: uma escolha com duas saídas, um 2 natural, uma
perícia à escolha, uma consequência que depende do SOC ou do sexo do Viajante. Agora elas podem ser
digitadas ([#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)). O sistema continua sem trazer
nenhuma carreira: ele faz funcionar as que o árbitro digita ou importa.

### ⚠ Mudanças incompatíveis

* **O MD-3 de leigo não se aplica mais durante a criação, a menos que você peça** (Core p.11). A
  edição 2022 do livro deixa fora da criação todo modificador dos capítulos seguintes; a regra *O MD-3
  de leigo aplica-se durante a criação*, que seguia uma resposta de 2018, fica portanto desativada por
  padrão. Um mundo que nunca a tinha alterado joga agora sem ela: para mantê-la, reative-a em *Regras
  opcionais e variantes*.
* **Um Revés rolado a partir de um Evento expulsa quando diz que expulsa** (Core p.18: um Revés
  expulsa salvo indicação em contrário). Uma linha de Eventos que remete aos Reveses pode deixar o
  Revés decidir: *Como disser o Revés*, no seu menu *Expulsa*. Uma linha acrescentada a uma tabela de
  Eventos começa nessa opção. **As linhas já digitadas não mudam**: em *Continua na carreira*, o Revés
  que elas rolam continua sem expulsar. Passe para *Como disser o Revés* as que não imprimem «você não
  é expulso», como o Evento 3 do Agente, o 8 do Artista e o 8 do Nobre.
* **O menu de Ferimentos não oferece mais *Sem ferimento*** (Core p.49). Ele servia para afastar a
  tabela no ramo que uma linha não tomava; agora quem faz isso é *O que ativa a rolagem na subtabela*.
  **Uma linha já digitada que só fere num ramo**, uma falha por exemplo, agora rola os Ferimentos
  toda vez: dê a ela essa condição.
* **Uma lesão de criação que leva uma característica a 0 não é mais uma crise para a vida toda**
  (Core p.49), sob a regra *Uma lesão de criação que chega a zero é uma crise de envelhecimento*,
  ativada por padrão. A crise só dura enquanto a característica fica em 0: os cuidados que a
  restabelecem lhe põem fim. Antes que as perdas se apliquem, o jogador vê o preço dos cuidados e pode
  distribuí-las de outro modo. Uma perda por envelhecimento a 0 continua sendo uma crise para a vida
  toda.
* **A mesma educação não pode ser cursada duas vezes** (Core p.16): outra pode seguir a primeira, mas
  a já cursada é recusada.
* **Um 12 natural na Progressão não retém mais um Viajante que um Evento impede de se realistar ou
  envia para outra carreira** (Core p.18; p.45, Evento 3 do Batedor): ele só pode sair, e a carreira
  se fecha. O 12 só o obriga a ficar contra a sua própria decisão de sair. Uma interpretação: o livro
  imprime as duas regras sem dizer qual prevalece.
* **Um Revés que expulsa custa a rolagem de Benefício do período, venha de onde vier** (Core p.18;
  p.23, Revés 2 do Agente). Até agora, só uma Sobrevivência falha a custava. Um Evento que expulsa sem
  passar por um Revés mantém a rolagem. Uma interpretação.
* **Um efeito sobre as rolagens de Benefício encontrado durante uma educação passa para a primeira
  carreira seguinte**, ganho ou perda, como os MD da formatura (Core p.16). Ele se perdia com a
  educação, que não tem rolagem de Benefício. Uma interpretação.

### Linhas de Eventos e de Reveses

O formulário de carreira agora registra o que essas linhas imprimem. Uma linha já digitada é jogada
como antes, exceto pelo que dizem as mudanças incompatíveis acima.

* **Duas rolagens à escolha, cada uma com a sua dificuldade** (Core p.45, Evento 3 do Batedor;
  [#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)): o bloco *Ou em vez disso* acrescenta
  uma *Outra rolagem*, com as suas perícias e a sua dificuldade. O jogador escolhe qual tentar, e os
  ramos da linha seguem a rolagem feita.
* **Cada consequência de uma linha toma o seu ramo** (Core p.23, p.45;
  [#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)): *O que ativa o que a linha concede*,
  *O que ativa a rolagem na subtabela*, *O que ativa a saída da carreira* e *O que ativa a carreira*
  juntam-se às condições que as rolagens de Benefício, o contador e as entradas pendentes já tinham. A
  saída e a carreira imposta agora são decididas depois da rolagem, e uma concessão feita *antes da
  rolagem* mas ligada a um ramo espera a rolagem. Uma linha já digitada fica em *Sempre*.
* **Um 2 natural** (Core p.23, Revés 3 do Agente; p.35, Evento 8 do Mercador): *Apenas se o teste da
  linha tirar um 2 natural*. Uma linha que imprime «role 2D» sem perícia é digitada só com uma
  dificuldade.
* **«Se você aceitar… se você recusar…»: uma única pergunta por linha** (Core p.46, Evento de Vida 11;
  p.57, Evento 3 do Prisioneiro). *Apenas se o Viajante aceitar* e *Apenas se o Viajante recusar* leem
  uma única resposta, pedida uma vez antes da rolagem; uma recusa não faz a rolagem. *Apenas se o
  Viajante o tomar* continua sendo uma pergunta por consequência.
* **A linha diz como rola os Ferimentos, e quem se fere** (Core p.49; p.23, Reveses 2 e 5 do Agente):
  *Uma vez*, *Duas vezes, ficando com a menor*, *Duas vezes, ficando com a maior*, *Gravemente ferido
  (um resultado de 2)*. Um só modo não pergunta nada, vários ficam à escolha do jogador, nenhum oferece
  os quatro. *Um próximo* se fere sem que o Viajante perca nada.
* **Uma perícia à escolha** (Core p.17, p.23, p.25, p.57): uma concessão de perícia pode deixar o
  jogador escolher — *Qualquer perícia*, *Uma perícia que já possui*, *Uma perícia obtida neste
  período*, *A perícia rolada* — exceto as listadas em *exceto, separadas por vírgulas*, como
  Jack-of-all-Trades. *Qualquer perícia* sugere as do Viajante, as do mundo e as dos compêndios, e
  aceita um nome que não está na lista.
* **Uma segunda concessão, com a sua própria condição** (Core p.17, Evento pré-carreira 4; p.31,
  Evento 3 do Artista; p.45, Evento 3 do Batedor): *O que a linha também concede*, para uma linha que
  dá uma coisa em cada ramo.
* **Uma rolagem com a perícia que a linha acabou de conceder** (Core p.17, Evento pré-carreira 10;
  p.27, Evento 3 do Cidadão): *com a perícia que a linha concedeu* ou *com uma perícia obtida neste
  período*.
* **Uma rolagem própria de uma designação** (Core p.37, Revés 3 da Marinha): o campo *Designação* de
  uma rolagem. Um Viajante nessa designação faz essa rolagem sem que lhe perguntem, e as das outras
  designações não lhe são oferecidas.
* **Uma linha condicionada ao estado do Viajante** (Aliens of Charted Space 1 p.45, p.137, p.259):
  *Condicionada a* uma característica entre dois limites, um sexo ou um degrau de contador. Cada
  consequência toma um lado, *Apenas se a condição da linha for atendida* ou *Apenas se a condição da
  linha não for atendida*, e o diário do período diz qual. A condição é lida uma vez, antes que a
  linha mude qualquer coisa, de modo que a perda de SOC que ela impõe não a faz mudar de lado. Uma
  condição não atendida não faz a pergunta da linha nem a sua rolagem opcional, e um Viajante sem
  sexo registrado não atende a nenhuma condição de sexo. Três interpretações.
* **Uma linha move um contador da espécie**, como o grau dos K'kree (Aliens of Charted Space 1
  p.131-137), e não mais só o da carreira.
* **Uma característica fixada, ou uma perda detida num mínimo** (Aliens of Charted Space 1 p.23,
  p.274): o modo *Definir como* dá à característica o valor digitado, num sentido ou no outro, já que
  um Aslan que virou Pária tem SOC 2 mesmo que estivesse mais baixo. A caixa *piso* aparece também com
  *Somar*, onde detém uma perda sem nunca subir um valor que já está abaixo dele. Duas interpretações.
* **Uma entrada pendente só para o período seguinte** (Core p.46, Evento incomum 1): *Apenas o período
  seguinte* desaparece quando o período seguinte se fecha.

### Tabelas compartilhadas

* **Uma linha pode rolar uma tabela própria da carreira** (Core p.57, o Evento de prisão do
  Prisioneiro; [#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)): o campo *Subtabela*
  aceita o nome de uma carreira do tipo *Tabela compartilhada*, rolada com 1D se as suas linhas param
  em 6, senão com 2D. Um nome que nenhuma tabela traz mostra um aviso e uma linha no diário; antes ele
  não fazia nada, ou rolava os Eventos de Vida no lugar.

### Educação pré-carreira

* **A rolagem de Comissão que a formatura permite é feita antes do primeiro período** (Core p.16-17;
  [#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)). Uma nova entrada pendente, *Rolagem
  de comissão antes do primeiro período*, vai no ramo *Formado* com o alcance *A primeira carreira
  depois de se formar*. Ao entrar nessa carreira, o jogador pode tentá-la: bem-sucedida, o Viajante
  começa na patente de oficial 1, com o seu bônus, e a Progressão do período continua aberta. Falha ou
  recusada, o primeiro período mantém a sua própria rolagem de Comissão, e um oficial que entra assim
  não recebe o bônus da patente 0 de praça: duas interpretações. **Uma educação já digitada não muda**:
  o seu MD e o seu sucesso automático esperam a rolagem do primeiro período; para seguir o livro,
  acrescente a entrada ao seu ramo *Formado*.
* **O que a formatura deixa termina com a primeira carreira** (Core p.16): uma carreira oferecida,
  imposta ou desbloqueada pela formatura desaparece assim que o Viajante entra numa carreira. Um
  formado de academia que entrava primeiro na Marinha mantinha a entrada direta no Exército.

### Psiônica

* **Um talento recebido no treinamento básico é um teste para aprendê-lo** (Core p.229), como numa
  tabela de perícias; antes ele era concedido no nível 0.
* **A Telepatia só é gratuita como o primeiríssimo talento** (Core p.228): um novo curso não a torna
  mais gratuita de novo.

### Baixa

* **As rolagens de Benefício extras por patente leem a patente mais alta alcançada** (Core p.46),
  patente de praça incluída: um sargento de patente 4 que recebeu uma comissão não dá mais baixa na sua
  patente de oficial 1. Duas carreiras que compartilham uma escala de patentes não compartilham mais a
  sua patente mais alta.
* **Vários MD de Benefício de uso único pendentes: a rolagem pergunta quais usa** (Core p.46). A
  janela *MD nesta rolagem* marca todos por padrão; os desmarcados esperam uma rolagem posterior.
* **Uma rolagem de Benefício descartada na tela de encerramento** não deixa mais pendente a sua
  escolha de MD.

### Documentação

* **O diário de auditoria das regras** (`mgt2.docs`) descreve a criação como ela está agora, e diz
  quais dos seus pontos são interpretações.

### Correções

* ⚠ **Um período encerrado por uma expulsão não se fechava** (Core p.11, p.18). Depois de um Revés que
  expulsa, a rolagem de perícia que a regra *Um Viajante expulso mantém a rolagem de perícia do
  período* mantém era recusada, e o período ficava aberto: nenhum período servido, quatro anos a menos
  de idade, e tudo o que conta períodos, do envelhecimento à PSI e à pensão, igualmente curto. O
  período agora se fecha com os seus quatro anos. **Um Viajante já criado não é corrigido**: se ele foi
  expulso durante a criação, confira a sua idade e os seus períodos.
* **Um nome de perícia é reconhecido seja como for que as suas palavras estejam separadas**
  ([#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)): «Jack of all Trades» é
  Jack-of-all-Trades. Escrito assim, ele mantinha o MD-3 de leigo, era oferecido como uma rolagem
  comum, o treinamento não o excluía, e uma concessão de criação criava um segundo item ao lado.
* **Uma perícia digitada com a sua especialidade**, «Pilot (spacecraft)», fica sob Pilot com a sua
  especialidade, em vez de virar uma perícia separada (Core p.19).
* **Mudar de designação repete a qualificação com os seus MD** (Core p.20): o MD de idade, o de
  carreira anterior, os MD condicionais e os da espécie, que faltavam.
* **Um MD de Progressão transferido para o teste de comissão, ou um sucesso automático, podia
  remover outra entrada parecida**, como o MD de Benefício de outra carreira (Core p.19). Cada um
  agora remove exatamente a entrada que usou.
* **Uma etapa feita sem carreira em andamento**, como os anagáticos no início de um período, não se
  repete mais (Core p.49).
* **Uma linha de tabela compartilhada rolada a partir de um Revés que não expulsa** não pode mais
  expulsar (Core p.23).

---

## [0.2.6]

**Verificado no Foundry VTT 14.369.**

### Criação

* **Um bônus de patente não sobe mais uma perícia que o Viajante já tem** (Core p.18;
  [#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)). Uma patente imprime sua perícia com
  um nível — Recon 1, Leadership 1 — e o Viajante só a ganha se esse nível for maior que o que ele
  tem. Uma concessão adicionada a uma linha de patente agora começa em *Apenas se for maior*; antes
  começava em *Conceder em 1, ou subir em 1*, que levava um Recon 1 a 2. **As carreiras digitadas
  antes da 0.2.6 não mudam**: passe os bônus de patente delas para *Apenas se for maior* à mão.
* **«SOC 10 ou SOC +1, o que for maior» fica mais fácil de achar**: uma concessão de Característica
  agora só oferece *Somar* e *Subir em 1, mas nunca abaixo de*, e a caixa *piso* aparece com o
  segundo, no lugar do valor que ele não lê.
* **Uma concessão só mostra os campos que o seu tipo usa**: uma concessão de Perícia não mostra mais
  uma característica, um Contato não mostra mais uma perícia, e assim por diante.

### Demonstração

* **Os bônus de patente de `Demo — Harbour Patrol` passam a *Apenas se for maior***: Seafarer 1 em
  Recruit e Investigate 1 em Senior Officer não sobem mais uma perícia que o Viajante já tem.

---

## [0.2.5]

**Verificado no Foundry VTT 14.368.**

### Criação

* **Uma linha que toma emprestadas as tabelas de outra carreira enfim as rola** (Core p.23, evento 8
  do Agente; [#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)). O modo *Suas tabelas são
  tomadas emprestadas, sem entrar* só escrevia uma frase no registro do período. Cada uma das três
  tabelas da carreira emprestada — Eventos, uma tabela de perícias, Reveses — é rolada no ramo que a
  linha indica: sempre, apenas se o seu teste passou, apenas se falhou, ou se o Viajante o tomar. O
  Viajante nunca entra nessa carreira.
* **Várias carreiras, ou qualquer uma**: *Nomeia outra carreira* aceita vários nomes separados por
  vírgulas («Rogue, Citizen») e o jogador escolhe um; em branco, qualquer outra carreira é oferecida.
* **A tabela de perícias é escolhida**: qualquer uma das suas tabelas de Designação, ou a sua tabela
  de Perícias de Serviço, Desenvolvimento Pessoal, Educação Avançada ou Oficial.
* **Um Revés emprestado nunca expulsa da carreira em curso**: quem decide é a linha que o toma
  emprestado, como em «Desastre! Role na tabela de Reveses». A rolagem de perícia emprestada não
  custa nada à do período.

---

## [0.2.4]

**Verificado no Foundry VTT 14.368.**

### Demonstração

* **`Demo — Harbour University`** entra nos itens de demonstração: uma universidade inventada, a
  contraparte de `Demo — Harbour Cadet School`. Ela ensina pela sua própria tabela de perícias, uma
  perícia no nível 0 e outra no nível 1, rola os seus próprios Eventos, e a formatura, com ou sem
  honras, deixa um MD de qualificação para `Demo — Harbour Patrol` e, com honras, um MD na primeira
  rolagem de Comissão.

---

## [0.2.3]

**Verificado no Foundry VTT 14.368.**

**A criação, relida regra por regra contra o livro.** Uma auditoria completa da criação de Viajantes
encontrou uns trinta pontos onde um campo, um controle ou uma regra existiam sem que nada os lesse: um
bônus de patente que nunca era pago, entradas pendentes sem efeito, um recrutamento reduzido a uma
frase. Todos foram corrigidos, e a educação pré-carreira enfim funciona
([#7](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/7)). O sistema continua sem trazer nenhuma
carreira e nenhuma tabela: ele faz funcionar as que o árbitro digita ou importa.

### ⚠ Mudanças incompatíveis

* **Uma comissão obtida fecha a rolagem de Progressão do período** (Core p.19). Da 0.2.0 à 0.2.2
  seguia-se a antiga atualização do livro, que permitia; a edição 2022 diz o contrário, e é ela que
  vale. Uma rolagem de Comissão falha deixa a Progressão aberta.
* **Cada rolagem do período é feita uma única vez** (Core p.18-19): uma etapa já feita é recusada em
  vez de ser repetida, e uma qualificação recusada fecha o período às outras carreiras, exceto a uma
  que esteja sempre aberta. O árbitro pode reabrir uma etapa feita por engano (↺ *Reabrir esta
  etapa*).
* **Uma carreira de cada vez**: soltar uma carreira em um Viajante que já serve em outra é recusado.
* **Uma carreira de entrada forçada, como o Prisioneiro, não se escolhe mais voluntariamente** (Core
  p.52): entra-se nela por uma condenação deixada pendente, pelo recrutamento ou pela mão do árbitro.
* **Migração dos mundos.** Nenhuma carreira servida tinha recebido sua designação nem sua escala de
  patentes. Na primeira vez que um mundo abre na 0.2.3, cada carreira já servida recebe sua designação
  onde ela falta e o modelo só oferece uma, e depois a escala que essa designação nomeia. **A patente
  nunca é alterada**, e os bônus de patente que a carreira nunca pagou não são pagos depois: o árbitro
  recebe a lista numa mensagem privada.
* **Para scripts e módulos**: o teste de uma linha de Eventos agora nomeia uma lista, `check.skills`,
  em vez de `check.skill` — um modelo salvo antes é lido como está. A linha de Contas médicas de uma
  carreira (`medicalBillsRow`) aceita um de três identificadores, `military`, `civilian` ou
  `independent`, e um rótulo digitado como o livro o imprime continua reconhecido.

### Educação pré-carreira

* **Uma carreira do tipo *Educação pré-carreira* enfim segue suas próprias regras** (Core p.16-17):
  só se entra durante os três primeiros períodos, uma tentativa por período, com o MD do período; uma
  recusa deixa o período para uma carreira.
* **Durante a educação**: as perícias que ela ensina — uma universidade as escolhe na própria tabela,
  uma academia militar as lê nas Perícias de Serviço da sua carreira —, uma rolagem nos Eventos
  pré-carreira, e **nem rolagem de Sobrevivência, nem Comissão, nem rolagem de Benefício**. O período
  conta mesmo assim para a idade, o envelhecimento e a PSI.
* **A formatura** é rolada como a educação a imprime, com suas honras, seu piso de fracasso e seus MD
  condicionais. O que ela deixa — um MD de qualificação, um MD ou um sucesso automático na primeira
  rolagem de Comissão, a entrada direta na carreira da academia — vale para **a primeira carreira
  tentada depois**, e se perde se essa carreira recusar o Viajante. Um cadete que fracassa sem tirar 2
  ou menos mantém sua vaga, sem rolagem de Comissão no primeiro período; um Evento «você não se forma»
  proíbe a rolagem.
* **Uma educação não é uma carreira anterior** (Core p.16): a primeira carreira depois dela mantém
  todo o seu treinamento básico e não sofre o MD−1 por carreira anterior, a menos que a nova regra
  opcional diga outra coisa. Duas educações seguidas são possíveis — uma interpretação: o livro só
  fixa a janela e uma tentativa por período.
* **O formulário de carreira ganha um bloco *Educação***: a janela, os MD por período, a carreira
  vinculada, a duração (os 22 + 2D3 anos do Companion se escrevem `4+2D3`), as perícias escolhidas, o
  que se concede ao entrar, e a formatura com seus três resultados. As opções do Companion (p.32-34)
  também se escrevem ali.

### Tabelas compartilhadas

* **Os Eventos de Vida, o Evento incomum, o Recrutamento, os Eventos pré-carreira e as Perícias de
  antecedentes têm um lugar**: cada uma é uma carreira do tipo *Tabela compartilhada*, que o árbitro
  vincula no menu *Tabelas de criação compartilhadas* das configurações do mundo. O sistema não traz
  nenhuma.
* **A ficha de uma tabela compartilhada mostra apenas o seu tipo e os seus Eventos**: o resto da
  carreira, que uma tabela não lê, continua salvo e volta se o tipo voltar a ser *Carreira*.
* **Uma vez vinculadas, elas são jogadas como as linhas de uma carreira**: um 7 em Eventos rola os
  Eventos de Vida, e uma linha que nomeia uma tabela a rola e a aplica — um contato, uma traição, um MD
  pendente, uma rolagem de Benefício perdida, o Prisioneiro. Sem tabela vinculada, o sistema continua
  dizendo qual rolar no livro.
* **O recrutamento é jogado** (Core p.19): uma qualificação recusada oferece o recrutamento, uma vez
  na vida, uma carreira sempre aberta como o Andarilho, ou decidir depois. O recrutamento rola a
  tabela vinculada e entra na carreira sorteada, na designação impressa, sem rolagem de qualificação.
  Um Evento que recruta impõe essa carreira no período seguinte (Core p.17).
* **As Perícias de antecedentes** oferecem sua lista onde a espécie não imprime nenhuma (Core p.9).

### O período

* **Entrar em uma carreira pede a designação**, antes da rolagem, e escreve a escala que ela nomeia.
  Mudar de designação no Agente, no Cidadão, no Artista ou no Mercador abre uma carreira nova (Core
  p.20): o período se fecha, e o seguinte se qualifica para a nova designação.
* **As entradas pendentes fazem o que dizem**: um sucesso automático passa a promoção ou a comissão
  sem dados, uma proibição impede a sua rolagem, uma carreira oferecida é entrada sem qualificação,
  uma carreira imposta é a única aberta, uma carreira bloqueada tira o *Continuar*, uma carreira
  desbloqueada dispensa a permissão do árbitro. Um MD de Progressão pode servir à rolagem de
  Comissão, à escolha do jogador (Core p.19). **O árbitro acrescenta ou retira uma entrada à mão.**
* **As linhas de Eventos**: seu efeito nas rolagens de Benefício pode depender do seu próprio teste,
  e as apostas da Marinha, do Mercador e do Malandro são jogadas (Core p.35, p.37, p.41) — uma aposta
  aceita, recusada ou escolhida entre as rolagens devidas, e uma vitória que rende metade da aposta,
  arredondada para cima. Um teste «se você aproveitar esta oportunidade» pode ser recusado. Uma linha
  pode conceder sua perícia **antes** do seu teste, como a Marinha e o Malandro imprimem; um teste
  impresso sobre duas ou três perícias é feito com a melhor do Viajante, e uma linha pode subir um
  nível na perícia usada, como o Mercador — uma interpretação da ordem impressa, que nenhuma errata
  resolve.
* **Ferimentos e cuidados médicos** (Core p.49): uma linha que remete aos Ferimentos os rola como a
  linha os imprime, o jogador distribui as perdas, e os cuidados custam Cr5000 por ponto, menos a
  parte do empregador lida nas Contas médicas; o resto é uma dívida, paga primeiro com o dinheiro da
  baixa (Core p.52).
* **Os anagáticos** (Core p.49): a partir de SOC 10, duas rolagens de Sobrevivência por período, os
  períodos de tratamento como MD positivo no envelhecimento, 1D × Cr25000 por período levados como
  dívida, e uma rolagem de envelhecimento assim que param; um 2 exato leva ao Prisioneiro.
* **O Prisioneiro** (Core p.52, p.57): o Limiar de Condicional é rolado na entrada, um detento não
  pode sair, e a libertação — pela Progressão ou por uma fuga — encerra a carreira.

### Espécies

* **Os três períodos mínimos dos Aslan numa carreira antes de tentar outra** (Aliens of Charted Space
  1 p.19): a decisão do período o lembra, uma carreira deixada por escolha antes da hora recusa a
  seguinte — a baixa continua aberta —, e uma carreira que a espécie isenta, ou que um Evento oferece
  ou impõe, nunca é recusada.
* **Uma carreira reservada a uma espécie ou a um sexo** recusa os outros Viajantes; uma espécie
  nomeada sem a sua variante admite todas elas.
* **Uma característica de substituição** — o CHA dos Vargr, a RES dos Hiver (Aliens of Charted Space 1
  p.179, 2 p.255) — aparece no lugar da que ela substitui e ocupa a posição dela no PUP.
* **Os modificadores e os dados de uma espécie podem depender do sexo**, como os do Gurvin (Aliens of
  Charted Space 4 p.167); um Viajante cujo sexo ainda não foi fixado rola os dados comuns, e a janela
  o diz.
* **A atribuição de características**: uma casa com os dados próprios da espécie, como o 1D+6 dos
  Hiver, mantém sua rolagem; um dado de vantagem se soma a esses dados; um valor impresso em vez de
  rolado, como o TER 0 dos Aslan, conta como fixado.
* **Um contador que *apenas sobe* nunca desce**, seja qual for a regra do mundo.
* **Um quadro de espécie impõe sua característica à rolagem de Sobrevivência e à Comissão**, como já
  fazia com a Progressão.

### Baixa

* **Uma rolagem de Benefício só é oferecida a uma carreira que ainda a deve** (Core p.46), e a
  contagem não fica mais abaixo de zero.
* **As cláusulas de repetição impressas** (Core p.47): uma arma recebida duas vezes pode virar um
  nível de perícia, mais um quarto da hipoteca é pago, uma Nave Batedora é rolada de novo.
* **Um aumento de característica para no máximo da espécie**, 15 para um humano (Core p.9), e o SOC
  excedente vindo de uma tabela de Benefícios vira cotas de nave (Core p.47).
* **As cotas de nave investidas na nave mantida** não pagam mais os Cr1000 anuais (Core p.48; contá-las
  por cota é uma interpretação), e encerrar a criação quando vários Viajantes mantêm uma nave é
  sinalizado.
* **Os modificadores permanentes chegam à rolagem de Benefício**, como o FOL 10+ dos Truthers
  (Companion p.36).
* **Os Cr10000 de equipamento que se pode comprar antes do jogo** são exibidos (Core p.46).

### Psiônica

* **Um novo treinamento psiônico custa Cr100000** (Core p.228): o primeiro é gratuito, e cada novo,
  que zera a penalidade cumulativa, é pago com o dinheiro do Viajante ou como dívida. Uma
  interpretação: o livro não dá nenhum preço durante a criação.
* **Um talento tirado numa tabela de perícias** é um teste para aprendê-lo (Core p.229), e não mais um
  talento ganho de imediato.

### Contatos

* **Um contato pode ser vinculado à ficha de um Viajante ou de um NPC**: solte o Ator na ficha do
  contato, que o abre com um clique e pode desvinculá-lo.

### Regras opcionais e variantes

* **A janela de regras é percorrida por domínio**: um menu à esquerda mostra uma página por vez, e
  as dezoito interpretações da criação — onde o livro é omisso ou ambíguo — têm uma página própria,
  organizada por etapa. Cada regra cabe numa linha e abre a sua explicação quando pedida; uma busca
  percorre todas as páginas, e um filtro mostra o que a sua mesa alterou, que o menu também conta.
* **Nova, ativada**: *Um Viajante expulso mantém a rolagem de perícia do período* — uma
  interpretação, já que o livro tira a rolagem de Benefício e a carreira sem dizer nada da rolagem de
  perícia (Core p.18). O registro do período diz em que sentido ela vale.
* **Nova, desativada**: *A educação pré-carreira conta como uma carreira anterior*.
* *O dinheiro gasto durante a criação vira dívida* cobre também os cuidados médicos, os anagáticos e
  um novo treinamento psiônico.

### Demonstração e documentação

* **`Demo — Harbour Cadet School`** entra nos itens de demonstração: uma academia vinculada a
  `Demo — Harbour Patrol`, para ver uma educação do começo ao fim.
* **`Demo — Harbour Life Events`** também: uma tabela compartilhada inventada, a vincular em *Tabelas
  de criação compartilhadas*, cujas linhas mostram o que uma tabela faz — o Evento incomum e os
  Ferimentos como subtabelas, uma rolagem de Benefício perdida, um Rival ou um Inimigo, uma traição,
  MD pendentes, uma proibição.
* **`Demo — Harbour Patrol` mostra as novas linhas de Eventos**: um teste opcional, uma aposta com a
  concessão antes do teste, um teste sobre duas perícias que sobe um nível na usada, um sucesso
  automático pendente. Ela paga o seu bônus de patente 0 e nomeia a sua linha de Contas médicas.
* **O diário de auditoria das regras** (`mgt2.docs`) descreve a criação como ela está agora.

### Correções

* **Os bônus de patente de praça e civis nunca eram pagos**: só um posto de oficial pagava, depois de
  uma comissão. A patente 0 é paga na entrada, e cada promoção paga a sua (Core p.19).
* **«Role na tabela de Reveses» não rolava a tabela** (Core p.23). Agora ela é rolada, e o Viajante
  permanece na carreira quando a linha o diz.
* ⚠ **O formulário de carreira apagava dados a cada salvamento**: a referência a um Outro Benefício,
  a relação de um contato (Aliado, Rival, Inimigo), o piso de «SOC 10 ou SOC +1» e uma lista de
  especialidades sumiam assim que outro campo era editado, e um MD de qualificação condicional não
  podia ser digitado. Uma carreira importada e depois retocada pode ter perdido algum: confira-a.
* **Um MD «para a sua próxima rolagem de Sobrevivência» era gasto pela rolagem de envelhecimento**, e
  um MD de Progressão duradouro se somava aos testes dos Eventos.
* **Um Revés que não expulsa anulava mesmo assim** o Evento, a Comissão e a Progressão do período
  (Core p.18).
* **Uma Conexão não acrescentava nada a uma perícia já possuída** (Core p.19): ela a sobe um nível,
  até 3.
* **As perdas do envelhecimento podiam cair todas na mesma característica** (Core p.49).
* **A Telepatia só era gratuita enquanto nenhum talento era possuído**: ela é gratuita enquanto
  nenhum teste foi tentado (Core p.228-229).
* **O número de perícias de antecedentes** diferia entre o chip e a janela de escolha, e uma espécie
  que as dá «além disso», como os Hiver, as via ocupar a contagem.
* **Uma coluna de Dinheiro vazia**, numa carreira digitada à mão, pagava Cr0 e gastava uma rolagem:
  agora ela pede o valor. Um benefício de característica ou de perícia escolhido à mão se aplica na
  hora.
* **A geração solo não concedia a sua perícia de nível 1**, e um Viajante morto em Iron Man seguia
  com o seu período (Companion p.13).

---

## [0.2.2]

**Verificado no Foundry VTT 14.368.**

### Correções

* **A janela *Regras opcionais e variantes* rola**: o fim da lista ficava inacessível, mesmo em tela
  cheia ([#6](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/6)). Três janelas tinham o mesmo
  defeito: a descrição completa de uma espécie, a escolha de um benefício de baixa e o *Treinamento
  psiônico*.
* Trocar de espécie durante a criação não exibe mais um aviso de compatibilidade no console.

---

## [0.2.1]

**Os passos que a criação nunca teve.** A 0.2.0 trouxe o laço de períodos sem os três passos que vêm
antes dele, e sem controles para várias regras que ela já calculava.

### Criação de Viajantes

* **As características agora rolam**, pela tela de criação — um chip antes dos períodos, que guarda o
  PUP obtido — e pelo banner da ficha assim que a criação começa.
* **Os quatro métodos de atribuição do ajuste funcionam**: em qualquer ordem, na ordem impressa, ou os
  12D do Companion atribuídos aos pares, variante heroica incluída. Onde um quadro impõe seus
  próprios dados, ou há dados de vantagem em jogo, a reserva é recusada **em uma frase** em vez de em
  silêncio.
* **As perícias de juventude agora são tomadas** (Core p.9) — DM de EDU + 3, um segundo chip antes
  dos períodos, no nível 0. Uma perícia que o quadro *declara* preenche sua própria linha: ela é
  imposta e não oferecida.
* **A Força Psiônica é testada e treinada** (Core p.228), onde a mesa adotou a característica:
  primeiro o teste, depois a janela de treinamento — a escada de talentos, a Telepatia grátis como
  primeira, a penalidade cumulativa por tentativa. **Um novo treinamento é um controle à parte**,
  porque quatro meses e Cr100000 não são efeito colateral de olhar, e é ele que enfim zera essa
  penalidade, como sua configuração sempre disse.
* **A regra de conexões agora é jogável** (Core p.19): dois Viajantes, uma perícia cada, o evento
  compartilhado anotado. Ela fica no cabeçalho da tela porque escreve em dois Viajantes de uma vez,
  o que nenhuma ficha consegue; as quatro recusas impressas são ditas pelo nome.
* **Uma traição vira uma relação em vez de inventar outra** (Core p.20): um Contato ou Aliado vira
  Rival ou Inimigo, e o recuo impresso vale quando não há nenhum.
* **Uma coluna aceita a espécie solta nela** — cabeçalho ou célula — e **substitui** a que já está
  lá, após confirmação. As trilhas que só o quadro anterior declarava vão junto.
* **O cabeçalho declara os termos da mesa**: o método de atribuição, e apenas o que se afasta do
  jogo impresso.

### Correções

* Soltar uma espécie em um Viajante em branco **tirava o botão *Começar* da ficha dele**.
* O que a tela de criação não pode aceitar agora é **recusado em voz alta** em vez de sumir.
* ⚠ **Um custo incorrido durante a criação levava os créditos abaixo de zero**, e a configuração
  *O dinheiro gasto durante a criação vira dívida* não tinha efeito nenhum. Esse custo agora paga o
  que há, carrega o resto como dívida, e **recusa por inteiro** onde a regra está desligada.

---

## [0.2.0]

**A maior versão que este sistema já teve.** A 0.1.x era uma ficha de personagem; a 0.2.0 é um sistema
de jogo. Sete tipos de Ator, dezoito tipos de Item, criação de Viajantes em grupo, combate espacial
e batalhas entre frotas, comércio especulativo e tráfego de escala, viagens e salto, adestramento, a
cadeia de dano completa, quarenta e nove regras opcionais, um compêndio de documentação em quatro
idiomas e uma demonstração comentada de cada tipo que o sistema declara.

### ⚠ Mudanças incompatíveis

* **Exige o Foundry VTT v14** (14.366 no mínimo). Não funciona mais nas v11 a v13.
* **O tipo de Ator `vehicule` desaparece**, substituído por `vehicle`, e **nenhuma migração é
  fornecida** — os dois não compartilham quase nenhum campo, então uma conversão não levaria quase
  nada. Um Ator do tipo antigo **não é apagado**: a linha dele continua no banco. Mas o Foundry não
  consegue mais construí-lo, então ele some do diretório de Atores e o console informa *is not a
  valid type* a cada carregamento. Se você tem veículos, **anote o que eles carregavam antes de
  atualizar** e digite-os de novo na ficha nova.
* **Soltar uma Espécie não altera mais a Característica armazenada.** A Espécie passa a ser um Item
  embarcado e seu modificador é derivado. A migração subtrai o bônus já gravado e **registra cada
  subtração** no console, por nome de Ator. Dois casos não podem ser resolvidos e são relatados em vez
  de adivinhados: um Viajante cuja Espécie sumiu do mundo fica exatamente como está, e **um Viajante
  que recebeu duas vezes a mesma Espécie mantém uma cópia do bônus** — nada nos dados distingue um
  soltar de dois. Verifique à mão.
* **O PUG digitado à mão desaparece**: ele deriva das seis Características canônicas.
* **O combustível muda de campo.** `fuelPerJump` vira `fuelPerMaxJump`, chega `fuelPerParsec`, e a
  linha *Combustível* do bloco de Finanças passa a ser um custo por tonelada mais um tanque cheio —
  antes cobrava um tanque por período, quantidade que nenhuma regra enuncia.
* **A folha de estilo é carregada na camada CSS `system`**, o que finalmente permite aos módulos
  sobrescrever o sistema de forma limpa — e muda a precedência se você tinha CSS próprio.

### Criação de Viajantes

* **Criação em grupo**, numa grade de Viajantes × períodos. Cada jogador rola pelo seu próprio
  Viajante; o árbitro acompanha todo mundo numa só tela.
* **Nada se perde se a sessão for interrompida.** Não há documento de sessão: cada resultado decidido
  é gravado no Ator no momento em que é decidido.
* **As carreiras são modelos que o árbitro escreve**, com um formulário completo: postos, designações,
  tabelas de perícias, benefícios, eventos e contratempos, recompensas. O sistema não traz nenhuma
  tabela de carreira — traz o registro que as faz funcionar.
* **As espécies são molduras de criação**, não blocos de parâmetros: uma espécie declara seus próprios
  períodos, testes, tabelas e trilhas. A sequência do livro básico é a moldura padrão.
* **Uma rolagem de qualificação pode carregar um DM condicional** — *DM+2 se SOC 9+*, a forma que
  algumas carreiras e algumas espécies imprimem, e que até agora era preciso lembrar e aplicar à mão.
* **Baixa**: benefícios, pensão, cotas de nave e um encerramento de grupo em que apenas um Viajante
  pode começar como proprietário de uma nave.
* **Vinte e duas regras opcionais de criação** (mais abaixo), dezesseis delas onde nenhum livro
  decide: os livros se calam, ou dizem duas coisas em duas linhas.
* **Registro assinado das perdas permanentes de Características** — envelhecimento, ferimentos,
  cuidados médicos — cuja soma é derivada. Funciona sem a criação e serve igualmente em jogo.
* **Adestramento**: um registro de programas, um por estudo em andamento, cada um indicando *qual
  livro o rege*. Os Períodos de Estudo do básico e os Pontos de Experiência do Companion são duas
  formas de mover o mesmo registro. Um programa pode mirar uma Característica (SOC e PSI excluídos), e
  um professor é um Ator cujo nível é lido no momento da rolagem.

### Combate

* **Combate espacial** — um subtipo de Combate próprio, com três fases por rodada e uma faixa de
  alcance para **cada par de naves**. O grupo é a nave, e sua tripulação age na Iniciativa da
  estrutura.
* **Batalhas entre frotas** (High Guard), atrás de um interruptor de regra opcional. Uma Ficha de nave
  de frota sobre a espaçonave, um motor que resolve num Fator de Ataque **sem rolagem para acertar**,
  esquadrões de caças, salvas de mísseis em voo, moral e dispersão. Numa batalha de frotas o grupo é a
  frota e a nave vira um combatente.
* **Mísseis e torpedos** (Companion cap. 29), atrás de três interruptores. Uma salva agora tem um
  **tipo** — padrão, dogfight, interceptador ou torpedo — e sua classe decide de quais faixas de
  alcance ela pode partir. A defesa se resolve em três camadas: defesa de área, defesa pontual e o
  fogo aproximado do básico. Um lançador em contêiner consome um ponto rígido, de modo que uma
  estrutura de menos de 100 toneladas não carrega nenhum.
* **Agarrão** — os oito resultados do livro: caído, desarmar, arremessar, dano, pistola ou lâmina
  curta, escapar, arrastar, continuar.
* **Duas armas**, **Faz-tudo** e **a ação prolongada interrompida** são aplicados.
* **Um modificador de Iniciativa permanente enfim tem onde pousar**, em todos os tipos de Ator. A
  ponte holográfica do básico e do High Guard (*DM+2 na Iniciativa*) é a primeira coisa a usá-lo.
* **Uma diagonal é medida em euclidiana**, como o Companion p.173 pede: dez quadros marcavam 15 m e
  agora marcam 21 m.
* **O alcance é medido a partir do alvo** na janela de rolagem, quando há um token marcado.

### Saúde, dano e recuperação

* **A cadeia de dano completa** — a ordem de dano é editada numa lista reordenável: arrastar para
  ordenar, remover, acrescentar a partir das Características disponíveis.
* **A carta de dano é resolvida do lado do defensor**: o jogador alvo a aplica, e a Armadura, a
  Proteção e o dano que ignora a armadura são considerados no lugar certo. **O dano que ignora a
  armadura estava documentado e não era aplicado** a Viajantes nem a NPCs.
* **Primeiros socorros, cirurgia e cuidados médicos** partem da carta de chat e escrevem nos Viajantes
  **controlados**. A cirurgia aplica o número digitado, que antes era exibido e descartado.
* **Recuperação psiônica**, com sua escala de horas.
* **Doenças, venenos e ferimentos são Itens**, e um traço de arma que inflige um **constrói o Item no
  defensor** — toda a mecânica existia e nada a chamava.
* **Doses de drogas e munição carregada**: uma dose é um Efeito Ativo, a munição carregada é uma
  derivação sobre a arma que a dispara.

### Espaçonaves, viagens e finanças

* **A nave carrega sua etapa de viagem** — aqui, próxima parada, distância em parsecs, fila — e seu
  nível real de combustível.
* **Salto e salto falho**, com o ramo do Companion, e um ajuste para o tempo percebido num salto
  atrasado.
* **A ficha impressa vence a fórmula.** Seis campos opcionais — pontos de estrutura, energia
  consumida, tonelagem de armadura, tonelagem e custo da ponte, combustível de salto — permitem
  transcrever uma nave publicada exatamente como impressa, com um marcador dizendo qual foi forçado.
* **Componentes de nave**, com verificação de projeto: seis conferências sobre tonelagem, energia e
  orçamento, atrás de um interruptor.
* **Computadores, programas e Largura de banda**: a soma contra o Processamento, o teto de Nível
  Tecnológico, o rebaixamento dos programas pesados demais e a exceção dos programas de Interface.
  Numa nave, quem limita é o NT **da estrutura**, nunca o do computador.
* **Hipoteca da nave**, com suas cotas, seu calendário, a opção de cobrança a cada quatro semanas, e
  **Fuga das dívidas**.
* **Um carimbo de manutenção**: a nave guarda o dia de campanha do seu último serviço, e a ficha diz
  de quantos períodos de quatro semanas ela está atrasada. Nada é rolado e nenhum modificador é
  derivado daí — o básico p.154 diz que a manutenção *deveria* ser feita, então os DM por tê-la pulado
  continuam sendo do árbitro.
* **Transferência de créditos** — a primeira tela do sistema que move dinheiro sob demanda.
* **Posto de tripulação** como tipo de Item: um posto é uma descrição de função, e dois artilheiros
  podem compartilhá-lo.

### Comércio

* **O Mundo vira um Ator**: Perfil Universal de Mundo colado de uma vez e analisado, dezoito códigos
  comerciais derivados com substituição Auto/Sim/Não para cada um, qualidade e preço do combustível,
  taxa de atracação, e o estado do comércio especulativo datado com o *Dia de campanha*.
* **Um mundo sabe onde está**: setor pelo nome e hex dentro desse setor — o par que os livros
  imprimem. O subsetor e uma coordenada absoluta derivam disso, de modo que dois mundos de setores
  diferentes passam a ser comparáveis. Conferido contra 1 165 mundos publicados sem uma única
  divergência.
* **Comércio especulativo**: as três tabelas do livro — os 18 códigos, a tabela 36×8 de Mercadorias e
  as 29 linhas de Preço Modificado. A tela aceita um **Mundo solto** e para de pedir o que o documento
  já sabe.
* **Tráfego de escala**: passageiros, frete e correio viram Itens na nave, e um **Manifesto** na ficha
  da nave permite entregar uma consignação e desembarcar um passagem.
* **Lote de carga** e **Passagem** como tipos de Item, com destino, prazo e tarifa — três campos que
  existiam desde o início e que nada jamais escrevia.
* **O circuito se fecha**: um preço negociado compra um lote e debita a tripulação, e o porão revende.

### Reputação e contratos

* **A Reputação (REP)** entra nas características que uma mesa pode adotar, desligada por padrão. Ela
  se lê como qualquer outra — `REP 0` vale DM−3 — e a rolagem de Mudança de reputação toma **DM−1 a
  cada quatro REP já conquistados**: um nome já feito é mais difícil de crescer. As onze
  circunstâncias impressas se sobrepõem de propósito, e **só a mais alta se aplica**: elas nunca são
  somadas.
* **Um contrato de recompensa** como tipo de Item, e ele é o documento **dos Viajantes** — a parte que
  o livro entrega a eles. As linhas do árbitro se dobram por cortesia na mesma ficha: a Reputação
  mínima, a última localização, quem sabe o quê, as complicações. O alvo pode ser uma pessoa, um lugar
  ou um objeto, e o alvo, o contratante, os associados e o caçador são cada um um Ator do mundo
  solto, que decai para um nome guardado para quem não pode vê-lo.
* **O grupo rola o próprio contrato.** As duas rolagens que o livro dá a eles — negociar a recompensa
  e se qualificar para um contrato que a Reputação deles não alcança — são feitas do assento dos
  jogadores, sobre um documento que de resto eles não podem editar.
* **Uma aba de geração** tira um das tabelas impressas: contratante, prioridade, alvo, recompensa,
  complicação — oito sorteios, cada um caindo no campo que o seu passo nomeia.

### O mundo ao redor dos Viajantes

* **Quatro comportamentos de região** — gravidade, temperatura, vácuo, radiação. Eles enunciam o
  intervalo e seu custo; **o sistema nunca agenda o tempo**. A rodada de combate é a única exceção,
  porque o Foundry já a conta.
* **Reserva** — um inventário que ninguém carrega: uma pilha de espólio, o estoque de uma loja, um
  esconderijo. Tem permissões próprias, e é toda a razão de ser um Ator.
* **Os recipientes funcionam fora de um Ator.** Uma bolsa criada na aba de Itens retém itens do mundo,
  enche-se arrastando um item sobre sua ficha e esvazia-se devolvendo o item à barra lateral. Apagar
  uma bolsa libera seu conteúdo em vez de levá-lo junto.
* **Os recipientes se aninham**, até cinco níveis, e o peso sobe pela cadeia. Um recipiente nunca pode
  acabar dentro de si mesmo.
* **Carga** atrás de um interruptor, lida na FOR e na RES atuais.

### Rolagens, cartas e pedidos

* **A janela de rolagem foi refeita**: a fórmula e o Efeito são lidos ao vivo enquanto você ajusta,
  incluindo Trunfo e Empecilho.
* **Cadeia de tarefas** — uma carta de rolagem pode citar a anterior e tirar dela seu modificador.
* **O Docket**: o árbitro compõe um pedido — perícia, característica, dificuldade, Trunfo ou
  Empecilho, prazo, um DM nomeado e seu motivo — resolve-o contra uma lista de Viajantes **antes de
  enviá-lo**, e o publica como uma carta que cada jogador responde do seu lugar.
* **As cartas de chat carregam seus dados**, então o Dice So Nice as anima.
* **Arrastar uma perícia ou uma arma para a barra de macros cria a rolagem certa.** Antes criava
  silenciosamente uma macro que abria a ficha do item.

### Interface

* **A ficha de personagem foi refeita**: coluna de Características com medidor de esgotamento, barra
  de abas trazida de volta para dentro da ficha, tabelas mais leves.
* **Modo de jogo e modo de edição** nas fichas, ao estilo dnd5e: os controles de estrutura somem
  enquanto você joga.
* **Uma só paleta, e ela é do leitor.** Quatro predefinições, onze cores de destaque e um eixo *claro
  ou escuro* que segue o Foundry por padrão ou o substitui apenas para este sistema. Todas as cores de
  uma ficha derivam desse único destaque, e cada cor de texto foi medida em 4,5:1 ou melhor sobre
  todos os fundos. Dois interruptores o acompanham: uma barra de janela escura nos dois fundos, e um
  par de sucesso e falha para daltonismo. Cinco ajustes pessoais, e nenhum pede para recarregar. **Os
  três temas da 0.1.x somem** — um cliente que carregava um é migrado e mantém a sua cor.
* **Fichas, diálogos e cartas de chat seguem o tema claro ou escuro do jogador.**
* **As fichas de item passam a cinco abas** sobre os mesmos blocos, com um cabeçalho acima: uma ficha
  de arma vai de 956 px para 489 px.
* **A ficha não é mais redesenhada inteira a cada tecla**: apenas as seções afetadas são
  reconstruídas.
* **Uma regra e sua página não são mais texto na ficha**: a ficha enuncia o que faz, e a regra por
  trás é uma dica de contexto.
* **Explorador de compêndios**, ao estilo dnd5e: compêndios do mundo e dos módulos, filtráveis por
  Nível Tecnológico, subtipo e escala.
* **Botão de criação dos compêndios do mundo** a partir dos ajustes: entrega a estrutura e nunca o
  conteúdo.

### Regras opcionais e variantes

**Quarenta e nove regras em seis grupos**: *Viajantes* 4, *Criação* 22, *Combate* 5, *Saúde* 4,
*Espaço* 11, *Naves e robôs* 3. Um único menu nos ajustes do mundo, e **nem todas começam
desligadas** — cada valor padrão é a leitura que os livros melhor sustentam, então uma regra opcional
vem desligada e uma regra que os livros imprimem *como* regra (carga, carregadores, radiação) vem
ligada.

Quatro formas: um interruptor, uma seleção múltipla (um conjunto), uma escolha de procedimento e uma
contagem — porque um booleano não consegue dizer *qual procedimento impresso está em vigor* quando
dois capítulos não são a negação um do outro. Dezesseis linhas não citam livro: catorze exibem *regra
da casa* e duas *não oficial*. Uma regra da casa existe exatamente onde os livros se calam, ou onde
dizem duas coisas em duas linhas.

Mudar um interruptor reprepara e redesenha as fichas abertas; nada pede para recarregar.

### Documentação e idiomas

* **O sistema traz seu primeiro compêndio**: `mgt2.docs`, um diário por idioma, vinte e três páginas
  cada. Cada página diz duas coisas sobre uma tela — **do que ela cuida por você** e **o que ela deixa
  para você na mesa**. É documentação *sobre o sistema*, nunca texto de regras.
* **Dois compêndios de demonstração, anotados**: um documento para **cada tipo e subtipo que o sistema
  declara** — 8 Atores e 27 Itens, todos chamados `Demo — `. Cada um carrega para que serve o
  documento, o que lê cada campo e a única armadilha que ele existe para mostrar. Um exemplo
  trabalhado em vez de um mundo inicial, e todos os seus números são inventados.
* **Quatro idiomas declarados** — francês, inglês, espanhol e português (Brasil), e **os quatro estão
  completos**. O francês é o alvo do sistema; o vocabulário espanhol e português segue as traduções
  comunitárias da Mongoose, e os títulos dos livros e os nomes de traços permanecem em inglês onde
  nenhuma edição publicada os nomeia.

### Correções

* `system.json` não gera mais avisos
  ([#3](https://github.com/JDR-Ninja/foundryvtt-mgt2/issues/3))
* As fontes Roboto, Roboto Condensed e Rubik Mono One eram usadas pelas fichas e nunca carregadas
* Os dados das linhas de inventário, perícias, talentos psiônicos e doenças não rolavam nada: só a
  iniciativa e as Características respondiam
* As notas financeiras nunca eram salvas (o campo tinha um nome ausente do esquema)
* O rótulo vertical das fichas de item continuava vermelho nos temas Mwamba e Azul
* Soltar um item sobre a linha de um recipiente no inventário não guardava nada: o gerenciador
  procurava uma classe CSS que nenhum modelo emitia
* **Seis tipos de Item não podiam ser soltos em nenhuma ficha do sistema**, quatro deles dos que
  compõem uma estrutura
* **Nenhuma zona de soltura era destacada corretamente**: o cache de arrasto ficava sempre vazio
* **Soltar uma pessoa na linha do segundo artilheiro a inscrevia na do primeiro**
* Uma nave-mãe pagava manutenção de todas as naves transportadas menos uma
* Os programas adicionados pelo botão `+` do bloco Computador eram invisíveis ao resto do sistema
* Uma perícia cujo nome já carrega sua especialidade — *Animais (Adestramento)* — a enunciava duas
  vezes
* O combustível de salto era calculado com o alcance máximo da nave em vez da taxa impressa (10 % da
  estrutura por parsec)
* **O botão de primeiros socorros sumia num mundo francês**, pois a lista de perícias de cura existia
  só em inglês
* Três ajustes não aplicavam nada até recarregar
* Uma chave de duração tinha um nome francês no dicionário inglês, e esse erro ficava **gravado em
  cada talento psiônico** medido em horas; a migração reescreve o valor
* Onze citações de página estavam uma página acima, três delas visíveis aos jogadores
* Os códigos comerciais exibiam sua condição em inglês fixo, o único texto do sistema a escapar da
  tradução

---

## [0.1.4] (2024-05-25)

### Correções
* Erro ao calcular o peso em vários eventos (soltar, apagar)

## [0.1.3] (2024-05-24)

### Correções
* Localização
* Acrescentar o valor da dificuldade no rótulo

### Novidades
* Suporte à v12

## [0.1.2] (2024-05-16)

### Correções
* Exibição da dificuldade nos Talentos Psiônicos
* Barra de rolagem acrescentada à ficha de personagem
* Arrastar e soltar nas fichas de Carreira, Doença, Contato e Espécie
* Estilo retirado das mensagens, à espera de uniformizá-las
* Diversos ajustes de CSS

### Novidades
* Tema Azul
* Modelo de Espécie melhorado: Descrição detalhada, Modificadores (tabela) e Traços (tabela)
* Ao soltar uma Espécie, suas informações são copiadas na ficha
* Duração acrescentada aos Talentos Psiônicos
* Botão nas mensagens para rolar a Duração de um Talento Psiônico
* Dificuldade acrescentada na janela de rolagens
