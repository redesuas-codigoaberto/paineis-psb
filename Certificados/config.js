/* ============================================================
 * CONFIGURAÇÃO DO CERTIFICADO — edite aqui a cada evento.
 * Textos entre {{ }} vêm da planilha (nome da coluna, sem acento, minúsculo).
 * Filtro especial: {{estado|do_estado}} -> "do Estado da Bahia", "do Distrito Federal"...
 * ============================================================ */
window.CERT_CONFIG = {
  evento: {
    nome: "Capacitação Nacional sobre a Metodologia do SPSBD-GC",
    cargaHoraria: "40 horas",
    nomeArquivo: "Certificado_SPSBD-GC", // prefixo do PDF baixado
  },

  frente: {
    fundo: "assets/fundo_frente.png", // arte 2000 x 1414 px (A4 paisagem), SEM os textos variáveis
    texto:
      "Certificamos {{ nome}}" + "representante {{estado|do_estado}}, participou da " +
      "Capacitação das Equipes Estaduais na Metodologia da Visita para o Serviço de Proteção Social Básica no Domicílio para Gestantes e Crianças" +
      "de 0 a 6 anos (SPSBD-GC), realizada em Brasília – DF, no período de 7 a 11 de dezembro " +
      "realizada no âmbito do Sistema Único de Assistência Social (SUAS), com carga horária total de 40 horas," +
      "no período de 07/12/2026 a 11/12/2026",
    signatario: "Rosilene Cristina Rocha", // nome de quem assina, acima da linha (vazio = só a linha da arte)
    assinaturaImagem: "assets/assinatura_final.png", // opcional: "assets/assinatura.png" (fundo transparente)
  },

  verso: {
    fundo: "", // opcional: arte própria do verso (2000 x 1414 px). Vazio = verso padrão desenhado
    titulo: "Conteúdo programático",
    // EXEMPLO — substitua pelos módulos reais
    modulos: [
      { titulo: "Módulo 1: Aspectos Conceituais sobre Proteção Social e o Serviço de Proteção Social Básica no Domicílio (SPSBD-GC)", carga: "4h",
      { titulo: "Módulo 2: A Importância da Primeira Infância", carga: "8h",
      { titulo: "Módulo 3: A Criança em seu Contexto e Atendimento com Equidade", carga: "12h",
      { titulo: "Módulo 4: O Pontapé Inicial do Atendimento no Domicílio e Território", carga: "8h",
      { titulo: "Módulo 5 – Gestão e monitoramento", carga: "4h",
      { titulo: "Módulo 6: O Planejamento da Visita Domiciliar", carga: "4h",
      { titulo: "Módulo 7: Usando Objetos da Casa, Atividades Cotidianas e Outros Materiais durante as Visitas", carga: "4h",
      { titulo: "Módulo 8: A Visita Domiciliar para a Pessoa Gestante", carga: "4h",
      { titulo: "Módulo 9: Construindo um Relacionamento com o(a) Cuidador(a)", carga: "4h",
      { titulo: "Módulo 10: Envolvendo Outros Membros da Família", carga: "4h",
      { titulo: "Módulo 11: Parentalidade e Fortalecimento de Vínculos Familiares Afetivos", carga: "4h",
      { titulo: "Módulo 12: Interação de Qualidade entre Cuidador(a) e Criança – Observando, Escutando, Compreendendo e Respondendo Adequadamente", carga: "4h",
      { titulo: "Módulo 13: Promovendo Práticas Parentais Protetivas", carga: "4h",
      { titulo: "Módulo 14: Elogio e Devolutiva", carga: "4h",
      { titulo: "Módulo 15: Oportunidade de Aprendizagem: Como Apoiar a Criança e o(a) Cuidador(a)", carga: "4h",
      { titulo: "Módulo 16 (identificado na apresentação como Módulo 16 – Supervisão e Monitoramento – Processos de Trabalho e Instrumentos, com objetivos numerados como Módulo 17)", carga: "4h",
       
      <br> 
      { titulo: "Nota",
        topicos: ["A presente capacitação constitui uma etapa estratégica para a implementação do Serviço de Proteção Social Básica no Domicílio para Gestantes e Crianças na Primeira Infância, reconhecendo os profissionais capacitados como referências técnicas para o apoio aos municípios aderidos e para a disseminação da metodologia de execução do Serviço, no âmbito das atribuições estaduais do SUAS."] },
    ],
  },

  textos: {
    instrucao: "Digite seu nome completo, como informado na inscrição.",
    naoEncontrado:
      "Não encontramos certificado para este nome. Confira se digitou o nome completo, " +
      "igual ao da inscrição. Se o problema continuar, entre em contato com a organização.",
  },
};
