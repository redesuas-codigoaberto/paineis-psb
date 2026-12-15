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
    fundo: "assets/fundo-frente.png", // arte 2000 x 1414 px (A4 paisagem), SEM os textos variáveis
    texto:
      "representante {{estado|do_estado}}, participou da Capacitação Nacional sobre a " +
      "Metodologia do Serviço de Proteção Social Básica no Domicílio para Gestantes e Crianças " +
      "de 0 a 6 anos (SPSBD-GC), realizada em Brasília – DF, no período de 7 a 11 de dezembro " +
      "de 2026, com carga horária de 40 horas.",
    signatario: "Rosilene Cristina Rocha", // nome de quem assina, acima da linha (vazio = só a linha da arte)
    assinaturaImagem: "", // opcional: "assets/assinatura.png" (fundo transparente)
  },

  verso: {
    fundo: "", // opcional: arte própria do verso (2000 x 1414 px). Vazio = verso padrão desenhado
    titulo: "Conteúdo programático",
    // EXEMPLO — substitua pelos módulos reais
    modulos: [
      { titulo: "Módulo 1 – Primeira infância e proteção social", carga: "8h",
        topicos: ["Marcos legais da primeira infância", "O SUAS e a proteção social básica", "Desenvolvimento infantil de 0 a 6 anos"] },
      { titulo: "Módulo 2 – O Serviço no Domicílio", carga: "8h",
        topicos: ["Objetivos e público do SPSBD-GC", "Gestantes e crianças: especificidades do acompanhamento", "Articulação com o PAIF"] },
      { titulo: "Módulo 3 – Metodologia das visitas", carga: "12h",
        topicos: ["Planejamento das visitas domiciliares", "Instrumentais e registros", "Vínculos e escuta qualificada"] },
      { titulo: "Módulo 4 – Território e intersetorialidade", carga: "8h",
        topicos: ["Rede socioassistencial e intersetorial", "Saúde, educação e assistência social"] },
      { titulo: "Módulo 5 – Gestão e monitoramento", carga: "4h",
        topicos: ["Indicadores do serviço", "Supervisão técnica"] },
    ],
  },

  textos: {
    instrucao: "Digite seu nome completo, como informado na inscrição.",
    naoEncontrado:
      "Não encontramos certificado para este nome. Confira se digitou o nome completo, " +
      "igual ao da inscrição. Se o problema continuar, entre em contato com a organização.",
  },
};
