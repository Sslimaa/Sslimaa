/**
 * Malha cicloviária estruturada de Maceió / AL
 * Coordenadas (lat, lng) baseadas na geografia real de Maceió.
 * Tipos de infraestrutura:
 *  - "ciclovia": pista segregada exclusiva para bicicletas
 *  - "ciclofaixa": faixa pintada na via compartilhada com trânsito
 *  - "compartilhada": calçada/via compartilhada ou ligação urbana
 */

window.MACEIO_NETWORK = {
  center: [-9.6498, -35.7089],
  zoom: 13,

  // Nós do grafo (pontos de interesse, cruzamentos e referências de Maceió)
  nodes: {
    pontal: { name: "Pontal da Barra (Rendeiras)", bairro: "Pontal da Barra", lat: -9.6968, lng: -35.7745, poi: true },
    lagoa_sul: { name: "Orla Lagunar (Trapiche / Prainha)", bairro: "Trapiche da Barra", lat: -9.6795, lng: -35.7640, poi: true },
    lagoa_norte: { name: "Orla da Lagoa Mundaú (Vergel)", bairro: "Vergel do Lago", lat: -9.6698, lng: -35.7525, poi: false },
    siqueira_sul: { name: "Av. Siqueira Campos (Trapiche)", bairro: "Trapiche da Barra", lat: -9.6745, lng: -35.7500, poi: false },
    hge: { name: "HGE / Estádio Rei Pelé", bairro: "Trapiche da Barra", lat: -9.6725, lng: -35.7418, poi: true },
    sobral: { name: "Praia da Avenida / Sobral", bairro: "Prado", lat: -9.6762, lng: -35.7420, poi: false },
    av_paz_oeste: { name: "Av. da Paz (Centro)", bairro: "Centro", lat: -9.6710, lng: -35.7355, poi: true },
    centro: { name: "Praça Deodoro / Centro", bairro: "Centro", lat: -9.6658, lng: -35.7352, poi: true },
    ifal: { name: "IFAL Campus Maceió", bairro: "Poço", lat: -9.6632, lng: -35.7248, poi: true },
    jaragua: { name: "Jaraguá / Porto", bairro: "Jaraguá", lat: -9.6696, lng: -35.7246, poi: true },
    pajucara_oeste: { name: "Pajuçara (Pavilhão do Artesanato)", bairro: "Pajuçara", lat: -9.6692, lng: -35.7145, poi: true },
    pajucara_leste: { name: "Pajuçara (Multieventos)", bairro: "Pajuçara", lat: -9.6680, lng: -35.7068, poi: true },
    marco_corais: { name: "Marco dos Corais (Ponta Verde)", bairro: "Ponta Verde", lat: -9.6664, lng: -35.6978, poi: true },
    ponta_verde_norte: { name: "Farol da Ponta Verde / Letreiro", bairro: "Ponta Verde", lat: -9.6584, lng: -35.6952, poi: true },
    sandoval: { name: "Av. Sandoval Arroxelas", bairro: "Ponta Verde", lat: -9.6602, lng: -35.7042, poi: false },
    almirante: { name: "Av. Álvaro Otacílio / Almirante", bairro: "Jatiúca", lat: -9.6512, lng: -35.6986, poi: false },
    vera_arruda_orla: { name: "Corredor Vera Arruda (Orla)", bairro: "Jatiúca", lat: -9.6485, lng: -35.7000, poi: true },
    vera_arruda_oeste: { name: "Corredor Vera Arruda (Av. Júlio Marques Luz)", bairro: "Jatiúca", lat: -9.6462, lng: -35.7072, poi: false },
    maceio_shopping: { name: "Maceió Shopping", bairro: "Mangabeiras", lat: -9.6482, lng: -35.7168, poi: true },
    jatiuca_norte: { name: "Praia de Jatiúca", bairro: "Jatiúca", lat: -9.6408, lng: -35.7008, poi: true },
    cruz_almas_sul: { name: "Cruz das Almas (Posto 7)", bairro: "Cruz das Almas", lat: -9.6335, lng: -35.6992, poi: false },
    parque_shopping: { name: "Parque Shopping Maceió", bairro: "Cruz das Almas", lat: -9.6272, lng: -35.7010, poi: true },
    josefa_melo: { name: "Av. Josefa de Melo", bairro: "Cruz das Almas", lat: -9.6238, lng: -35.7130, poi: false },
    jacarecica: { name: "Praia de Jacarecica", bairro: "Jacarecica", lat: -9.6152, lng: -35.6912, poi: true },
    rota_mar_leste: { name: "Rota do Mar (Jacarecica)", bairro: "Jacarecica", lat: -9.6122, lng: -35.7020, poi: false },
    rota_mar_oeste: { name: "Rota do Mar (Benedito Bentes / Serraria)", bairro: "Serraria", lat: -9.5918, lng: -35.7225, poi: false },
    praca_centenario: { name: "Praça Centenário", bairro: "Farol", lat: -9.6548, lng: -35.7368, poi: true },
    farol_igreja: { name: "Farol / Av. Fernandes Lima (Meio)", bairro: "Farol", lat: -9.6405, lng: -35.7358, poi: false },
    gruta: { name: "Gruta de Lourdes (Av. Fernandes Lima)", bairro: "Gruta de Lourdes", lat: -9.6242, lng: -35.7354, poi: true },
    facima: { name: "Av. Fernandes Lima / Facima", bairro: "Canaã", lat: -9.6115, lng: -35.7358, poi: false },
    durval_sul: { name: "Av. Durval de Góes Monteiro (Tabuleiro)", bairro: "Tabuleiro do Martins", lat: -9.5942, lng: -35.7445, poi: true },
    durval_norte: { name: "Durval de Góes Monteiro (Viaduto BR-316)", bairro: "Cidade Universitária", lat: -9.5675, lng: -35.7625, poi: false },
    ufal: { name: "UFAL (Campus A. C. Simões)", bairro: "Cidade Universitária", lat: -9.5556, lng: -35.7752, poi: true },
    parque_mulher: { name: "Parque da Mulher / Jatiúca", bairro: "Jatiúca", lat: -9.6495, lng: -35.7098, poi: true },
    juca_sampaio: { name: "Av. Juca Sampaio (Barro Duro)", bairro: "Barro Duro", lat: -9.6285, lng: -35.7222, poi: false },
    marcio_canuto: { name: "Av. Márcio Canuto (Feitosa)", bairro: "Feitosa", lat: -9.6368, lng: -35.7248, poi: true },
    via_expressa_sul: { name: "Via Expressa (Menino Marcelo / Serraria)", bairro: "Serraria", lat: -9.5980, lng: -35.7305, poi: false },
    via_expressa_norte: { name: "Via Expressa (Benedito Bentes / Shopping Pátio)", bairro: "Benedito Bentes", lat: -9.5752, lng: -35.7322, poi: true }
  },

  // Arestas (trechos de ciclovias, ciclofaixas e ligações urbanas)
  // Cada trecho contém waypoints intermediários para seguir o traçado real das avenidas/orla.
  segments: [
    // === ORLA MARÍTIMA (CICLOVIAS SEGREGADAS) ===
    {
      id: "orla-pontal-sobral",
      name: "Ciclovia do Pontal da Barra / Avenida da Paz",
      type: "ciclovia",
      from: "pontal",
      to: "sobral",
      lighting: "Boa",
      surface: "Asfalto/Concreto",
      description: "Trecho à beira-mar ligando o Pontal da Barra ao Sobral/Prado.",
      path: [[-9.6968, -35.7745], [-9.6905, -35.7642], [-9.6834, -35.7532], [-9.6762, -35.7420]]
    },
    {
      id: "orla-av-paz",
      name: "Ciclovia da Avenida da Paz",
      type: "ciclovia",
      from: "sobral",
      to: "av_paz_oeste",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Trecho plano com vista para a Praia da Avenida.",
      path: [[-9.6762, -35.7420], [-9.6736, -35.7388], [-9.6710, -35.7355]]
    },
    {
      id: "orla-jaragua",
      name: "Ciclovia de Jaraguá (Av. da Paz)",
      type: "ciclovia",
      from: "av_paz_oeste",
      to: "jaragua",
      lighting: "Boa",
      surface: "Concreto",
      description: "Conecta o Centro ao histórico bairro de Jaraguá.",
      path: [[-9.6710, -35.7355], [-9.6704, -35.7302], [-9.6696, -35.7246]]
    },
    {
      id: "orla-pajucara-1",
      name: "Ciclovia de Pajuçara (Porto → Artesanato)",
      type: "ciclovia",
      from: "jaragua",
      to: "pajucara_oeste",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Trecho muito movimentado e iluminado na orla da Pajuçara.",
      path: [[-9.6696, -35.7246], [-9.6695, -35.7198], [-9.6692, -35.7145]]
    },
    {
      id: "orla-pajucara-2",
      name: "Ciclovia da Praia de Pajuçara",
      type: "ciclovia",
      from: "pajucara_oeste",
      to: "pajucara_leste",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Passa pelo Pavilhão do Artesanato e Praça Multieventos.",
      path: [[-9.6692, -35.7145], [-9.6687, -35.7106], [-9.6680, -35.7068]]
    },
    {
      id: "orla-ponta-verde-1",
      name: "Ciclovia de Ponta Verde (Marco dos Corais)",
      type: "ciclovia",
      from: "pajucara_leste",
      to: "marco_corais",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Trecho plano e panorâmico rumo ao Marco dos Corais.",
      path: [[-9.6680, -35.7068], [-9.6672, -35.7022], [-9.6664, -35.6978]]
    },
    {
      id: "orla-ponta-verde-2",
      name: "Ciclovia da Praia de Ponta Verde (Farol)",
      type: "ciclovia",
      from: "marco_corais",
      to: "ponta_verde_norte",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Um dos trechos mais procurados para lazer e exercício.",
      path: [[-9.6664, -35.6978], [-9.6626, -35.6962], [-9.6584, -35.6952]]
    },
    {
      id: "orla-jatiuca-1",
      name: "Ciclovia Ponta Verde → Jatiúca",
      type: "ciclovia",
      from: "ponta_verde_norte",
      to: "almirante",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Contorna o início da orla de Jatiúca.",
      path: [[-9.6584, -35.6952], [-9.6548, -35.6968], [-9.6512, -35.6986]]
    },
    {
      id: "orla-jatiuca-2",
      name: "Ciclovia Orla de Jatiúca (Vera Arruda)",
      type: "ciclovia",
      from: "almirante",
      to: "vera_arruda_orla",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Conecta a orla diretamente ao Corredor Vera Arruda.",
      path: [[-9.6512, -35.6986], [-9.6498, -35.6993], [-9.6485, -35.7000]]
    },
    {
      id: "orla-jatiuca-3",
      name: "Ciclovia da Praia de Jatiúca",
      type: "ciclovia",
      from: "vera_arruda_orla",
      to: "jatiuca_norte",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Trecho reto e rápido ao longo da praia.",
      path: [[-9.6485, -35.7000], [-9.6446, -35.7005], [-9.6408, -35.7008]]
    },
    {
      id: "orla-cruz-almas",
      name: "Ciclovia da Praia de Cruz das Almas",
      type: "ciclovia",
      from: "jatiuca_norte",
      to: "cruz_almas_sul",
      lighting: "Boa",
      surface: "Concreto",
      description: "Segue pela orla de Cruz das Almas em direção ao litoral norte.",
      path: [[-9.6408, -35.7008], [-9.6372, -35.7001], [-9.6335, -35.6992]]
    },
    {
      id: "orla-cruz-parque",
      name: "Ciclovia Cruz das Almas → Parque Shopping",
      type: "ciclovia",
      from: "cruz_almas_sul",
      to: "parque_shopping",
      lighting: "Boa",
      surface: "Concreto",
      description: "Acesso seguro ao Parque Shopping Maceió.",
      path: [[-9.6335, -35.6992], [-9.6305, -35.7002], [-9.6272, -35.7010]]
    },
    {
      id: "orla-jacarecica",
      name: "Ciclovia AL-101 Norte (Cruz das Almas → Jacarecica)",
      type: "ciclovia",
      from: "parque_shopping",
      to: "jacarecica",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Pista segregada seguindo para as praias do litoral norte.",
      path: [[-9.6272, -35.7010], [-9.6215, -35.6962], [-9.6152, -35.6912]]
    },

    // === ORLA LAGUNAR (CICLOVIA) ===
    {
      id: "lagoa-mundau-1",
      name: "Ciclovia da Orla da Lagoa Mundaú (Pontal → Trapiche)",
      type: "ciclovia",
      from: "pontal",
      to: "lagoa_sul",
      lighting: "Regular",
      surface: "Concreto",
      description: "Vista para a Lagoa Mundaú ligando o Pontal ao Trapiche.",
      path: [[-9.6968, -35.7745], [-9.6880, -35.7702], [-9.6795, -35.7640]]
    },
    {
      id: "lagoa-mundau-2",
      name: "Ciclovia da Orla Lagunar (Vergel)",
      type: "ciclovia",
      from: "lagoa_sul",
      to: "lagoa_norte",
      lighting: "Boa",
      surface: "Concreto",
      description: "Trecho revitalizado da orla lagunar.",
      path: [[-9.6795, -35.7640], [-9.6745, -35.7582], [-9.6698, -35.7525]]
    },

    // === CORREDOR VERA ARRUDA / JATIÚCA / MANGABEIRAS ===
    {
      id: "vera-arruda-main",
      name: "Ciclovia do Corredor Vera Arruda",
      type: "ciclovia",
      from: "vera_arruda_orla",
      to: "vera_arruda_oeste",
      lighting: "Ótima",
      surface: "Concreto liso",
      description: "Parque linear arborizado ideal para ciclistas urbanos.",
      path: [[-9.6485, -35.7000], [-9.6473, -35.7036], [-9.6462, -35.7072]]
    },
    {
      id: "vera-parque-mulher",
      name: "Ciclovia do Parque da Mulher",
      type: "ciclovia",
      from: "vera_arruda_oeste",
      to: "parque_mulher",
      lighting: "Boa",
      surface: "Concreto",
      description: "Ligação arborizada pelo Parque da Mulher em Jatiúca.",
      path: [[-9.6462, -35.7072], [-9.6479, -35.7086], [-9.6495, -35.7098]]
    },
    {
      id: "parque-mulher-shopping",
      name: "Ciclovia / Ciclofaixa Maceió Shopping",
      type: "ciclofaixa",
      from: "parque_mulher",
      to: "maceio_shopping",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Acesso prático da Jatiúca para a região do Maceió Shopping.",
      path: [[-9.6495, -35.7098], [-9.6489, -35.7134], [-9.6482, -35.7168]]
    },

    // === AV. FERNANDES LIMA / DURVAL DE GÓES MONTEIRO (EIXO CENTRAL) ===
    {
      id: "fernandes-lima-1",
      name: "Ciclovia da Av. Fernandes Lima (Centenário → Farol)",
      type: "ciclovia",
      from: "praca_centenario",
      to: "farol_igreja",
      lighting: "Ótima",
      surface: "Concreto/Madeira",
      description: "Principal corredor cicloviário da parte alta ligando o Centro ao Farol.",
      path: [[-9.6548, -35.7368], [-9.6475, -35.7362], [-9.6405, -35.7358]]
    },
    {
      id: "fernandes-lima-2",
      name: "Ciclovia da Av. Fernandes Lima (Farol → Gruta)",
      type: "ciclovia",
      from: "farol_igreja",
      to: "gruta",
      lighting: "Ótima",
      surface: "Concreto/Madeira",
      description: "Pista exclusiva bem sinalizada no canteiro central da Fernandes Lima.",
      path: [[-9.6405, -35.7358], [-9.6324, -35.7356], [-9.6242, -35.7354]]
    },
    {
      id: "fernandes-lima-3",
      name: "Ciclovia da Av. Fernandes Lima (Gruta → Facima)",
      type: "ciclovia",
      from: "gruta",
      to: "facima",
      lighting: "Boa",
      surface: "Concreto",
      description: "Continuação da ciclovia até as imediações da Facima/Canaã.",
      path: [[-9.6242, -35.7354], [-9.6178, -35.7356], [-9.6115, -35.7358]]
    },
    {
      id: "durval-1",
      name: "Ciclovia da Av. Durval de Góes Monteiro (Facima → Tabuleiro)",
      type: "ciclovia",
      from: "facima",
      to: "durval_sul",
      lighting: "Boa",
      surface: "Concreto",
      description: "Trecho entregue ligando a Fernandes Lima ao Tabuleiro do Martins.",
      path: [[-9.6115, -35.7358], [-9.6030, -35.7402], [-9.5942, -35.7445]]
    },
    {
      id: "durval-2",
      name: "Ciclovia da Av. Durval de Góes Monteiro (Tabuleiro → BR-316)",
      type: "ciclovia",
      from: "durval_sul",
      to: "durval_norte",
      lighting: "Boa",
      surface: "Concreto",
      description: "Pista exclusiva até o viaduto da BR-316.",
      path: [[-9.5942, -35.7445], [-9.5808, -35.7535], [-9.5675, -35.7625]]
    },
    {
      id: "durval-ufal",
      name: "Acesso UFAL (Cidade Universitária)",
      type: "ciclofaixa",
      from: "durval_norte",
      to: "ufal",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Ligação cicloviária da Durval de Góes Monteiro ao Campus A. C. Simões.",
      path: [[-9.5675, -35.7625], [-9.5615, -35.7690], [-9.5556, -35.7752]]
    },

    // === JOSEFA DE MELO E ROTA DO MAR ===
    {
      id: "josefa-melo-seg",
      name: "Ciclovia da Av. Josefa de Melo",
      type: "ciclovia",
      from: "parque_shopping",
      to: "josefa_melo",
      lighting: "Boa",
      surface: "Concreto",
      description: "Subida/descida ligando o litoral à região do Barro Duro/Serraria.",
      path: [[-9.6272, -35.7010], [-9.6256, -35.7070], [-9.6238, -35.7130]]
    },
    {
      id: "rota-do-mar-1",
      name: "Ciclovia da Rota do Mar (Jacarecica)",
      type: "ciclovia",
      from: "jacarecica",
      to: "rota_mar_leste",
      lighting: "Boa",
      surface: "Asfalto/Concreto",
      description: "Corredor que conecta Jacarecica à parte alta da cidade.",
      path: [[-9.6152, -35.6912], [-9.6138, -35.6966], [-9.6122, -35.7020]]
    },
    {
      id: "rota-do-mar-2",
      name: "Ciclovia da Rota do Mar (Serraria)",
      type: "ciclovia",
      from: "rota_mar_leste",
      to: "rota_mar_oeste",
      lighting: "Regular",
      surface: "Concreto",
      description: "Ligação direta entre o litoral norte e o eixo da Via Expressa.",
      path: [[-9.6122, -35.7020], [-9.6020, -35.7122], [-9.5918, -35.7225]]
    },

    // === CICLOFAIXAS URBANAS ===
    {
      id: "sandoval-arroxelas",
      name: "Ciclofaixa da Av. Sandoval Arroxelas",
      type: "ciclofaixa",
      from: "pajucara_leste",
      to: "sandoval",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Ciclofaixa interna em Ponta Verde.",
      path: [[-9.6680, -35.7068], [-9.6641, -35.7055], [-9.6602, -35.7042]]
    },
    {
      id: "sandoval-orla",
      name: "Ciclofaixa Sandoval → Farol da Ponta Verde",
      type: "ciclofaixa",
      from: "sandoval",
      to: "ponta_verde_norte",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Conexão rápida para o farol e orla de Ponta Verde.",
      path: [[-9.6602, -35.7042], [-9.6594, -35.6996], [-9.6584, -35.6952]]
    },
    {
      id: "sandoval-parque",
      name: "Ciclofaixa Ponta Verde → Parque da Mulher",
      type: "ciclofaixa",
      from: "sandoval",
      to: "parque_mulher",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Alternativa interna evitando o trânsito da orla.",
      path: [[-9.6602, -35.7042], [-9.6548, -35.7070], [-9.6495, -35.7098]]
    },
    {
      id: "siqueira-campos",
      name: "Ciclofaixa da Av. Siqueira Campos",
      type: "ciclofaixa",
      from: "lagoa_norte",
      to: "siqueira_sul",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Atende moradores do Trapiche e Prado.",
      path: [[-9.6698, -35.7525], [-9.6722, -35.7512], [-9.6745, -35.7500]]
    },
    {
      id: "siqueira-hge",
      name: "Ciclofaixa Trapiche (Siqueira Campos → HGE)",
      type: "ciclofaixa",
      from: "siqueira_sul",
      to: "hge",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Acesso ao HGE e Estádio Rei Pelé.",
      path: [[-9.6745, -35.7500], [-9.6736, -35.7458], [-9.6725, -35.7418]]
    },
    {
      id: "juca-sampaio",
      name: "Ciclofaixa da Av. Juca Sampaio (Barro Duro)",
      type: "ciclofaixa",
      from: "josefa_melo",
      to: "juca_sampaio",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Eixo importante de ligação entre Cruz das Almas e Barro Duro.",
      path: [[-9.6238, -35.7130], [-9.6262, -35.7176], [-9.6285, -35.7222]]
    },
    {
      id: "juca-gruta",
      name: "Ciclofaixa Barro Duro → Gruta de Lourdes",
      type: "ciclofaixa",
      from: "juca_sampaio",
      to: "gruta",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Conecta a Juca Sampaio à ciclovia da Fernandes Lima.",
      path: [[-9.6285, -35.7222], [-9.6264, -35.7288], [-9.6242, -35.7354]]
    },
    {
      id: "marcio-canuto",
      name: "Ciclovia da Av. Márcio Canuto (Feitosa)",
      type: "ciclovia",
      from: "juca_sampaio",
      to: "marcio_canuto",
      lighting: "Boa",
      surface: "Concreto",
      description: "Liga o Barro Duro ao Feitosa.",
      path: [[-9.6285, -35.7222], [-9.6326, -35.7235], [-9.6368, -35.7248]]
    },
    {
      id: "via-expressa-1",
      name: "Ciclofaixa Av. Menino Marcelo (Via Expressa)",
      type: "ciclofaixa",
      from: "juca_sampaio",
      to: "via_expressa_sul",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Faixa exclusiva em trecho da Via Expressa.",
      path: [[-9.6285, -35.7222], [-9.6132, -35.7262], [-9.5980, -35.7305]]
    },
    {
      id: "via-expressa-2",
      name: "Ciclofaixa Via Expressa (Serraria → Benedito Bentes)",
      type: "ciclofaixa",
      from: "via_expressa_sul",
      to: "via_expressa_norte",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Segue rumo ao Shopping Pátio Maceió.",
      path: [[-9.5980, -35.7305], [-9.5865, -35.7314], [-9.5752, -35.7322]]
    },

    // === VIAS COMPARTILHADAS / LIGAÇÕES URBANAS ===
    {
      id: "link-hge-sobral",
      name: "Ligação HGE ↔ Praia da Avenida",
      type: "compartilhada",
      from: "hge",
      to: "sobral",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Atenção ao fluxo de veículos na conexão com a Av. da Paz.",
      path: [[-9.6725, -35.7418], [-9.6744, -35.7419], [-9.6762, -35.7420]]
    },
    {
      id: "link-av-paz-centro",
      name: "Ligação Av. da Paz ↔ Praça Deodoro",
      type: "compartilhada",
      from: "av_paz_oeste",
      to: "centro",
      lighting: "Boa",
      surface: "Asfalto/Paralelepípedo",
      description: "Trecho urbano central com trânsito moderado.",
      path: [[-9.6710, -35.7355], [-9.6684, -35.7353], [-9.6658, -35.7352]]
    },
    {
      id: "link-centro-centenario",
      name: "Ligação Centro ↔ Praça Centenário",
      type: "compartilhada",
      from: "centro",
      to: "praca_centenario",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Subida da Ladeira dos Martírios/Farol até a ciclovia da Fernandes Lima.",
      path: [[-9.6658, -35.7352], [-9.6604, -35.7360], [-9.6548, -35.7368]]
    },
    {
      id: "link-centro-ifal",
      name: "Ligação Centro ↔ IFAL Maceió",
      type: "compartilhada",
      from: "centro",
      to: "ifal",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Acesso pela região do Poço.",
      path: [[-9.6658, -35.7352], [-9.6646, -35.7300], [-9.6632, -35.7248]]
    },
    {
      id: "link-ifal-jaragua",
      name: "Ligação IFAL ↔ Jaraguá",
      type: "compartilhada",
      from: "ifal",
      to: "jaragua",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Descida plana até a orla de Jaraguá.",
      path: [[-9.6632, -35.7248], [-9.6664, -35.7247], [-9.6696, -35.7246]]
    },
    {
      id: "link-ifal-shopping",
      name: "Ligação Poço ↔ Maceió Shopping",
      type: "compartilhada",
      from: "ifal",
      to: "maceio_shopping",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Acesso pela Av. Comendador Gustavo Paiva (atenção ao trânsito).",
      path: [[-9.6632, -35.7248], [-9.6556, -35.7208], [-9.6482, -35.7168]]
    },
    {
      id: "link-shopping-marcio",
      name: "Ligação Mangabeiras ↔ Feitosa",
      type: "compartilhada",
      from: "maceio_shopping",
      to: "marcio_canuto",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Conexão entre o Maceió Shopping e a Av. Márcio Canuto.",
      path: [[-9.6482, -35.7168], [-9.6425, -35.7208], [-9.6368, -35.7248]]
    },
    {
      id: "link-marcio-farol",
      name: "Ligação Feitosa ↔ Av. Fernandes Lima (Farol)",
      type: "compartilhada",
      from: "marcio_canuto",
      to: "farol_igreja",
      lighting: "Boa",
      surface: "Asfalto",
      description: "Acesso direto à ciclovia da Fernandes Lima.",
      path: [[-9.6368, -35.7248], [-9.6386, -35.7302], [-9.6405, -35.7358]]
    },
    {
      id: "link-rota-via-expressa",
      name: "Ligação Rota do Mar ↔ Via Expressa",
      type: "compartilhada",
      from: "rota_mar_oeste",
      to: "via_expressa_sul",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Conecta os corredores da Serraria.",
      path: [[-9.5918, -35.7225], [-9.5950, -35.7265], [-9.5980, -35.7305]]
    },
    {
      id: "link-durval-via-expressa",
      name: "Ligação Durval de Góes Monteiro ↔ Via Expressa",
      type: "compartilhada",
      from: "durval_sul",
      to: "via_expressa_sul",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Ligação transversal na parte alta.",
      path: [[-9.5942, -35.7445], [-9.5960, -35.7375], [-9.5980, -35.7305]]
    },
    {
      id: "link-benedito-durval",
      name: "Ligação Benedito Bentes ↔ Durval / BR-316",
      type: "compartilhada",
      from: "via_expressa_norte",
      to: "durval_norte",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Acesso ao trecho norte da Durval e UFAL.",
      path: [[-9.5752, -35.7322], [-9.5712, -35.7475], [-9.5675, -35.7625]]
    },
    {
      id: "link-shopping-cruz",
      name: "Ligação Maceió Shopping ↔ Josefa de Melo",
      type: "compartilhada",
      from: "maceio_shopping",
      to: "josefa_melo",
      lighting: "Regular",
      surface: "Asfalto",
      description: "Caminho pela Av. Comendador Gustavo Paiva (atenção ao fluxo).",
      path: [[-9.6482, -35.7168], [-9.6360, -35.7150], [-9.6238, -35.7130]]
    }
  ]
};
