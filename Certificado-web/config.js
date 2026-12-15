/* ============================================================
 * CONFIGURAÇÃO DO CERTIFICADO — edite aqui a cada evento.
 * Textos entre {{ }} vêm da planilha (nome da coluna, sem acento, minúsculo).
 * {{estado|representante}} -> "representante do Estado da Bahia, " (vazio se não houver estado)
 * {{estado|do_estado}}     -> "do Estado da Bahia", "do Distrito Federal"...
 * ============================================================ */
window.CERT_CONFIG = {
  evento: {
    nome: "Capacitação Nacional sobre a Metodologia do SPSBD-GC",
    cargaHoraria: "20 horas", // vazio = não aparece no verso
    nomeArquivo: "Certificado_SPSBD-GC", // prefixo do PDF baixado
  },

  frente: {
    fundo: "assets/fundo-frente.png", // arte 2000 x 1414 px, já com a assinatura
    texto:
      "{{estado|representante}}participou da Capacitação Nacional sobre a Metodologia do " +
      "Serviço de Proteção Social Básica no Domicílio para Gestantes e Crianças de 0 a 6 anos " +
      "(SPSBD-GC), realizada em Brasília – DF, no período de 7 a 11 de dezembro de 2026, com carga horária de 20 horas.",
    signatario: "", // a arte já traz o nome de quem assina
    assinaturaImagem: "assets/assinatura.png", // fundo transparente
  },

  verso: {
    fundo: "", // opcional: arte própria do verso (2000 x 1414 px). Vazio = verso padrão desenhado
    titulo: "Conteúdo programático",
    subtitulo: "Metodologia da Visita para o Serviço de Proteção Social Básica no Domicílio " +
      "para Gestantes e Crianças de 0 a 6 anos (SPSBD-GC)",
    // Cada módulo: { numero, titulo } — opcional: carga: "4h", topicos: ["...", "..."]
    modulos: [
      { numero: 1, titulo: "Aspectos Conceituais sobre Proteção Social e o Serviço de Proteção Social Básica no Domicílio (SPSBD-GC)" },
      { numero: 2, titulo: "A Importância da Primeira Infância" },
      { numero: 3, titulo: "A Criança em seu Contexto e Atendimento com Equidade" },
      { numero: 4, titulo: "O Pontapé Inicial do Atendimento no Domicílio e Território" },
      { numero: 5, titulo: "A Visita Domiciliar – Passo a Passo" },
      { numero: 6, titulo: "O Planejamento da Visita Domiciliar" },
      { numero: 7, titulo: "Usando Objetos da Casa, Atividades Cotidianas e Outros Materiais durante as Visitas" },
      { numero: 8, titulo: "A Visita Domiciliar para a Pessoa Gestante" },
      { numero: 9, titulo: "Construindo um Relacionamento com o(a) Cuidador(a)" },
      { numero: 10, titulo: "Envolvendo Outros Membros da Família" },
      { numero: 11, titulo: "Parentalidade e Fortalecimento de Vínculos Familiares Afetivos" },
      { numero: 12, titulo: "Interação de Qualidade entre Cuidador(a) e Criança – Observando, Escutando, Compreendendo e Respondendo Adequadamente" },
      { numero: 13, titulo: "Promovendo Práticas Parentais Protetivas" },
      { numero: 14, titulo: "Elogio e Devolutiva" },
      { numero: 15, titulo: "Oportunidade de Aprendizagem: Como Apoiar a Criança e o(a) Cuidador(a)" },
      { numero: 16, titulo: "Supervisão e Monitoramento – Processos de Trabalho e Instrumentos" },
    ],
    // Nota exibida no fim do verso (vazio = sem nota)
    nota:
      "A presente capacitação constitui uma etapa estratégica para a implementação do Serviço de " +
      "Proteção Social Básica no Domicílio para Gestantes e Crianças na Primeira Infância, reconhecendo " +
      "os profissionais capacitados como referências técnicas para o apoio aos municípios aderidos e " +
      "para a disseminação da metodologia de execução do Serviço, no âmbito das atribuições estaduais do SUAS.",
  },

  textos: {
    instrucao: "Digite seu nome completo, como informado na inscrição.",
    naoEncontrado:
      "Não encontramos certificado para este nome. Confira se digitou o nome completo, " +
      "igual ao da inscrição. Se o problema continuar, entre em contato com a organização.",
  },
};
