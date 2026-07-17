// ─── Pontuação padrão (admin pode alterar no Firebase) ──────────────────────
export const pontuacao = {
  placarExato:      5,
  diferencaGols:    2,
  resultado:        1,
  artilheiroPorGol: 2,
}

// ─── Códigos ISO para bandeiras (FlagCDN) ────────────────────────────────────
export function codigoPais(nome) {
  const c = {
    'Brasil':'br','Argentina':'ar','França':'fr','Alemanha':'de','Espanha':'es',
    'Portugal':'pt','Inglaterra':'gb-eng','Itália':'it','Países Baixos':'nl',
    'Bélgica':'be','Croácia':'hr','Uruguai':'uy','México':'mx',
    'Estados Unidos':'us','Canadá':'ca','Japão':'jp','Coreia do Sul':'kr',
    'Austrália':'au','Marrocos':'ma','Senegal':'sn','Gana':'gh','Egito':'eg',
    'Tunísia':'tn','Costa do Marfim':'ci','África do Sul':'za','Suécia':'se',
    'Arábia Saudita':'sa','Irã':'ir','Qatar':'qa','Uzbequistão':'uz',
    'Jordânia':'jo','Iraque':'iq','Suíça':'ch','Áustria':'at','Noruega':'no',
    'Ucrânia':'ua','Escócia':'gb-sct','Turquia':'tr','Rep. Tcheca':'cz',
    'Paraguai':'py','Colômbia':'co','Equador':'ec','Panamá':'pa','Haiti':'ht',
    'Curaçao':'cw','Nova Zelândia':'nz','Cabo Verde':'cv','Congo (RD)':'cd',
    'Argélia':'dz','Macedônia do Norte':'mk','Bósnia-Herz.':'ba',
  }
  return c[nome] || null
}

// ─── Converte data+horário BRT para objeto Date correto em qualquer fuso ─────
// O sufixo -03:00 fixa o fuso como UTC-3 (Brasília), independente do dispositivo
export function horaBRT(data, horario) {
  return new Date(`${data}T${horario}:00-03:00`)
}

// ─── Helper ──────────────────────────────────────────────────────────────────
function jogo(id, data, horario, fase, grupo, timeCasa, timeVisitante, cidade, estadio, rodada = null) {
  return {
    jogoId: String(id).padStart(3, '0'),
    rodada, fase, grupo, data, horario,
    timeCasa, timeVisitante, cidade, estadio,
    resultado: null, status: 'aberto',
  }
}

// ─── Calendário completo Le Konde 2026 (104 jogos) ───────────────────────────────
// Horários em BRT (Brasília) · Fonte: FIFA / Trivela.com.br
export const jogos = [

  // ══════════════════════════ 1ª RODADA ══════════════════════════
  jogo(1,  "2026-06-11","16:00","Grupos","A","México",         "África do Sul",  "Cidade do México","Estádio Azteca",          1),
  jogo(2,  "2026-06-11","23:00","Grupos","A","Coreia do Sul",  "Rep. Tcheca",    "Guadalajara",     "Estadio Akron",           1),
  jogo(3,  "2026-06-12","16:00","Grupos","B","Canadá",         "Bósnia-Herz.",   "Toronto",         "BMO Field",               1),
  jogo(4,  "2026-06-12","22:00","Grupos","D","Estados Unidos", "Paraguai",       "Los Angeles",     "SoFi Stadium",            1),
  jogo(5,  "2026-06-14","01:00","Grupos","D","Austrália",      "Turquia",        "Vancouver",       "BC Place",                1),
  jogo(6,  "2026-06-13","16:00","Grupos","B","Qatar",          "Suíça",          "San Francisco",   "Levi's Stadium",          1),
  jogo(7,  "2026-06-13","19:00","Grupos","C","Brasil",         "Marrocos",       "Nova Jersey",     "MetLife Stadium",         1),
  jogo(8,  "2026-06-13","22:00","Grupos","C","Haiti",          "Escócia",        "Boston",          "Gillette Stadium",        1),
  jogo(9,  "2026-06-14","14:00","Grupos","E","Alemanha",       "Curaçao",        "Houston",         "NRG Stadium",             1),
  jogo(10, "2026-06-14","17:00","Grupos","F","Países Baixos",  "Japão",          "Dallas",          "AT&T Stadium",            1),
  jogo(11, "2026-06-14","20:00","Grupos","E","Costa do Marfim","Equador",        "Filadélfia",      "Lincoln Financial Field", 1),
  jogo(12, "2026-06-14","23:00","Grupos","F","Suécia",         "Tunísia",        "Monterrey",       "Estádio BBVA",            1),
  jogo(13, "2026-06-15","13:00","Grupos","H","Espanha",        "Cabo Verde",     "Atlanta",         "Mercedes-Benz Stadium",   1),
  jogo(14, "2026-06-15","16:00","Grupos","G","Bélgica",        "Egito",          "Seattle",         "Lumen Field",             1),
  jogo(15, "2026-06-15","19:00","Grupos","H","Arábia Saudita", "Uruguai",        "Miami",           "Hard Rock Stadium",       1),
  jogo(16, "2026-06-15","22:00","Grupos","G","Irã",            "Nova Zelândia",  "Los Angeles",     "SoFi Stadium",            1),
  jogo(17, "2026-06-17","01:00","Grupos","J","Áustria",        "Jordânia",       "San Francisco",   "Levi's Stadium",          1),
  jogo(18, "2026-06-16","16:00","Grupos","I","França",         "Senegal",        "Nova Jersey",     "MetLife Stadium",         1),
  jogo(19, "2026-06-16","19:00","Grupos","I","Iraque",         "Noruega",        "Boston",          "Gillette Stadium",        1),
  jogo(20, "2026-06-16","22:00","Grupos","J","Argentina",      "Argélia",        "Kansas City",     "Arrowhead Stadium",       1),
  jogo(21, "2026-06-17","14:00","Grupos","K","Portugal",       "Congo (RD)",     "Houston",         "NRG Stadium",             1),
  jogo(22, "2026-06-17","17:00","Grupos","L","Inglaterra",     "Croácia",        "Dallas",          "AT&T Stadium",            1),
  jogo(23, "2026-06-17","20:00","Grupos","L","Gana",           "Panamá",         "Toronto",         "BMO Field",               1),
  jogo(24, "2026-06-17","23:00","Grupos","K","Uzbequistão",    "Colômbia",       "Cidade do México","Estádio Azteca",           1),

  // ══════════════════════════ 2ª RODADA ══════════════════════════
  jogo(25, "2026-06-18","13:00","Grupos","A","Rep. Tcheca",    "África do Sul",  "Atlanta",         "Mercedes-Benz Stadium",   2),
  jogo(26, "2026-06-18","16:00","Grupos","B","Suíça",          "Bósnia-Herz.",   "Los Angeles",     "SoFi Stadium",            2),
  jogo(27, "2026-06-18","19:00","Grupos","B","Canadá",         "Qatar",          "Vancouver",       "BC Place",                2),
  jogo(28, "2026-06-18","22:00","Grupos","A","México",         "Coreia do Sul",  "Guadalajara",     "Estadio Akron",           2),
  jogo(29, "2026-06-20","01:00","Grupos","D","Turquia",        "Paraguai",       "San Francisco",   "Levi's Stadium",          2),
  jogo(30, "2026-06-19","16:00","Grupos","D","Estados Unidos", "Austrália",      "Seattle",         "Lumen Field",             2),
  jogo(31, "2026-06-19","19:00","Grupos","C","Escócia",        "Marrocos",       "Boston",          "Gillette Stadium",        2),
  jogo(32, "2026-06-19","21:30","Grupos","C","Brasil",         "Haiti",          "Filadélfia",      "Lincoln Financial Field", 2),
  jogo(33, "2026-06-21","01:00","Grupos","F","Tunísia",        "Japão",          "Monterrey",       "Estádio BBVA",            2),
  jogo(34, "2026-06-20","14:00","Grupos","F","Países Baixos",  "Suécia",         "Houston",         "NRG Stadium",             2),
  jogo(35, "2026-06-20","17:00","Grupos","E","Alemanha",       "Costa do Marfim","Toronto",         "BMO Field",               2),
  jogo(36, "2026-06-20","21:00","Grupos","E","Equador",        "Curaçao",        "Kansas City",     "Arrowhead Stadium",       2),
  jogo(37, "2026-06-21","13:00","Grupos","H","Espanha",        "Arábia Saudita", "Atlanta",         "Mercedes-Benz Stadium",   2),
  jogo(38, "2026-06-21","16:00","Grupos","G","Bélgica",        "Irã",            "Los Angeles",     "SoFi Stadium",            2),
  jogo(39, "2026-06-21","19:00","Grupos","H","Uruguai",        "Cabo Verde",     "Miami",           "Hard Rock Stadium",       2),
  jogo(40, "2026-06-21","22:00","Grupos","G","Nova Zelândia",  "Egito",          "Vancouver",       "BC Place",                2),
  jogo(41, "2026-06-22","14:00","Grupos","J","Argentina",      "Áustria",        "Dallas",          "AT&T Stadium",            2),
  jogo(42, "2026-06-22","18:00","Grupos","I","França",         "Iraque",         "Filadélfia",      "Lincoln Financial Field", 2),
  jogo(43, "2026-06-22","21:00","Grupos","I","Noruega",        "Senegal",        "Nova Jersey",     "MetLife Stadium",         2),
  jogo(44, "2026-06-23","00:00","Grupos","J","Jordânia",       "Argélia",        "San Francisco",   "Levi's Stadium",          2),
  jogo(45, "2026-06-23","14:00","Grupos","K","Portugal",       "Uzbequistão",    "Houston",         "NRG Stadium",             2),
  jogo(46, "2026-06-23","17:00","Grupos","L","Inglaterra",     "Gana",           "Boston",          "Gillette Stadium",        2),
  jogo(47, "2026-06-23","20:00","Grupos","L","Panamá",         "Croácia",        "Toronto",         "BMO Field",               2),
  jogo(48, "2026-06-23","23:00","Grupos","K","Colômbia",       "Congo (RD)",     "Guadalajara",     "Estadio Akron",           2),

  // ══════════════════════════ 3ª RODADA ══════════════════════════
  jogo(49, "2026-06-24","16:00","Grupos","B","Suíça",          "Canadá",         "Vancouver",       "BC Place",                3),
  jogo(50, "2026-06-24","16:00","Grupos","B","Bósnia-Herz.",   "Qatar",          "Seattle",         "Lumen Field",             3),
  jogo(51, "2026-06-24","19:00","Grupos","C","Escócia",        "Brasil",         "Miami",           "Hard Rock Stadium",       3),
  jogo(52, "2026-06-24","19:00","Grupos","C","Marrocos",       "Haiti",          "Atlanta",         "Mercedes-Benz Stadium",   3),
  jogo(53, "2026-06-24","22:00","Grupos","A","Rep. Tcheca",    "México",         "Cidade do México","Estádio Azteca",           3),
  jogo(54, "2026-06-24","22:00","Grupos","A","África do Sul",  "Coreia do Sul",  "Monterrey",       "Estádio BBVA",            3),
  jogo(55, "2026-06-25","17:00","Grupos","E","Equador",        "Alemanha",       "Nova Jersey",     "MetLife Stadium",         3),
  jogo(56, "2026-06-25","17:00","Grupos","E","Curaçao",        "Costa do Marfim","Filadélfia",      "Lincoln Financial Field", 3),
  jogo(57, "2026-06-25","20:00","Grupos","F","Japão",          "Suécia",         "Dallas",          "AT&T Stadium",            3),
  jogo(58, "2026-06-25","20:00","Grupos","F","Tunísia",        "Países Baixos",  "Kansas City",     "Arrowhead Stadium",       3),
  jogo(59, "2026-06-25","23:00","Grupos","D","Turquia",        "Estados Unidos", "Los Angeles",     "SoFi Stadium",            3),
  jogo(60, "2026-06-25","23:00","Grupos","D","Paraguai",       "Austrália",      "San Francisco",   "Levi's Stadium",          3),
  jogo(61, "2026-06-26","16:00","Grupos","I","Noruega",        "França",         "Boston",          "Gillette Stadium",        3),
  jogo(62, "2026-06-26","16:00","Grupos","I","Senegal",        "Iraque",         "Toronto",         "BMO Field",               3),
  jogo(63, "2026-06-26","21:00","Grupos","H","Cabo Verde",     "Arábia Saudita", "Houston",         "NRG Stadium",             3),
  jogo(64, "2026-06-26","21:00","Grupos","H","Uruguai",        "Espanha",        "Guadalajara",     "Estadio Akron",           3),
  jogo(65, "2026-06-27","00:00","Grupos","G","Egito",          "Irã",            "Seattle",         "Lumen Field",             3),
  jogo(66, "2026-06-27","00:00","Grupos","G","Nova Zelândia",  "Bélgica",        "Vancouver",       "BC Place",                3),
  jogo(67, "2026-06-27","18:00","Grupos","L","Panamá",         "Inglaterra",     "Nova Jersey",     "MetLife Stadium",         3),
  jogo(68, "2026-06-27","18:00","Grupos","L","Croácia",        "Gana",           "Filadélfia",      "Lincoln Financial Field", 3),
  jogo(69, "2026-06-27","20:30","Grupos","K","Colômbia",       "Portugal",       "Miami",           "Hard Rock Stadium",       3),
  jogo(70, "2026-06-27","20:30","Grupos","K","Congo (RD)",     "Uzbequistão",    "Atlanta",         "Mercedes-Benz Stadium",   3),
  jogo(71, "2026-06-27","23:00","Grupos","J","Argélia",        "Áustria",        "Kansas City",     "Arrowhead Stadium",       3),
  jogo(72, "2026-06-27","23:00","Grupos","J","Jordânia",       "Argentina",      "Dallas",          "AT&T Stadium",            3),

  // ══════════════════════════ RODADA DE 32 ══════════════════════════
  jogo(73,  "2026-06-28","16:00","Rod. 32", "-","África do Sul","Canadá","Los Angeles",      "SoFi Stadium",             null),
  jogo(74,  "2026-06-29","14:00","Rod. 32", "-","Brasil","Japão","Houston",           "NRG Stadium",         null),
  jogo(75,  "2026-06-29","17:30","Rod. 32", "-","Alemanha","Paraguai","Boston",        "Gillette Stadium",             null),
  jogo(76,  "2026-06-29","22:00","Rod. 32", "-","Países Baixos","Marrocos","Monterrey",          "Estádio BBVA",              null),
  jogo(77,  "2026-06-30","14:00","Rod. 32", "-","Costa do Marfim","Noruega","Nova Jersey",      "MetLife Stadium",          null),
  jogo(78,  "2026-06-30","18:00","Rod. 32", "-","França","Suécia","Dallas",           "AT&T Stadium",             null),
  jogo(79,  "2026-06-30","23:00","Rod. 32", "-","México","Equador","Cidade do México", "Estádio Azteca",           null),
  jogo(80,  "2026-07-01","13:00","Rod. 32", "-","Inglaterra","Congo (RD)","Atlanta",          "Mercedes-Benz Stadium",    null),
  jogo(81,  "2026-07-01","17:00","Rod. 32", "-","Bélgica","Senegal","San Francisco",    "Levi's Stadium",           null),
  jogo(82,  "2026-07-01","21:00","Rod. 32", "-","Estados Unidos","Bósnia-Herz.","Seattle",          "Lumen Field",              null),
  jogo(83,  "2026-07-02","16:00","Rod. 32", "-","Espanha","Áustria","Toronto",          "BMO Field",                null),
  jogo(84,  "2026-07-02","20:00","Rod. 32", "-","Portugal","Croácia","Los Angeles",      "SoFi Stadium",             null),
  jogo(85,  "2026-07-03","00:00","Rod. 32", "-","Suíça","Argélia","Vancouver",        "BC Place",                 null),
  jogo(86,  "2026-07-03","15:00","Rod. 32", "-","Austrália","Egito","Miami",            "Hard Rock Stadium",        null),
  jogo(87,  "2026-07-03","19:00","Rod. 32", "-","Argentina","Cabo Verde","Kansas City",      "Arrowhead Stadium",        null),
  jogo(88,  "2026-07-03","22:30","Rod. 32", "-","Colômbia","Gana","Dallas",           "AT&T Stadium",             null),

  // ══════════════════════════ OITAVAS ══════════════════════════
  jogo(89,  "2026-07-04","14:00","Oitavas", "-","Canadá","Marrocos","Filadélfia",       "Lincoln Financial Field",  null),
  jogo(90,  "2026-07-04","18:00","Oitavas", "-","Paraguai","França","Houston",          "NRG Stadium",              null),
  jogo(91,  "2026-07-05","17:00","Oitavas", "-","Brasil","Noruega","Nova Jersey",      "MetLife Stadium",          null),
  jogo(92,  "2026-07-05","21:00","Oitavas", "-","México","Inglaterra","Cidade do México", "Estádio Azteca",           null),
  jogo(93,  "2026-07-06","16:00","Oitavas", "-","Portugal","Espanha","Dallas",           "AT&T Stadium",             null),
  jogo(94,  "2026-07-06","21:00","Oitavas", "-","Estados Unidos","Bélgica","Seattle",          "Lumen Field",              null),
  jogo(95,  "2026-07-07","13:00","Oitavas", "-","Argentina","Egito","Atlanta",          "Mercedes-Benz Stadium",    null),
  jogo(96,  "2026-07-07","17:00","Oitavas", "-","Suíça","Colômbia","Vancouver",        "BC Place",                 null),

  // ══════════════════════════ QUARTAS ══════════════════════════
  jogo(97,  "2026-07-09","17:00","Quartas", "-","França","Marrocos","Boston",           "Gillette Stadium",         null),
  jogo(98,  "2026-07-10","16:00","Quartas", "-","Espanha","Bélgica","Los Angeles",      "SoFi Stadium",             null),
  jogo(99,  "2026-07-11","18:00","Quartas", "-","Noruega","Inglaterra","Miami",            "Hard Rock Stadium",        null),
  jogo(100, "2026-07-11","22:00","Quartas", "-","Argentina","Suíça","Kansas City",      "Arrowhead Stadium",        null),

  // ══════════════════════════ SEMIFINAIS ══════════════════════════
  jogo(101, "2026-07-14","16:00","Semifinal","-","França","Espanha","Dallas",          "AT&T Stadium",             null),
  jogo(102, "2026-07-15","16:00","Semifinal","-","Inglaterra","Argentina","Atlanta",         "Mercedes-Benz Stadium",    null),

  // ══════════════════════════ 3º LUGAR & FINAL ══════════════════════════
  jogo(103, "2026-07-18","18:00","3º Lugar", "-","França","Inglaterra","Miami",           "Hard Rock Stadium",        null),
  jogo(104, "2026-07-19","16:00","Final",    "-","Espanha","Argentina","Nova Jersey",     "MetLife Stadium",          null),
]