globalThis.AstroReading = (() => {
  const topics = {
    Sol: ['Identidad y propósito','tus prioridades y tu sentido de dirección','una decisión que quieras tomar con criterio propio'],
    Luna: ['Emociones y cuidado','lo que necesitas para sentirte a gusto','un cambio de ritmo o una necesidad que no has expresado'],
    Mercurio: ['Comunicación y aprendizaje','tus conversaciones e ideas','un mensaje pendiente o algo que quieras comprender'],
    Venus: ['Relaciones y valores','la manera en que das y recibes afecto','un acuerdo que refleje lo que valoras'],
    Marte: ['Iniciativa y límites','el uso de tu energía y tu iniciativa','una tarea que puedas empezar o un límite que puedas expresar'],
    Júpiter: ['Crecimiento y oportunidades','el margen para aprender o ampliar tus opciones','una oportunidad concreta que puedas examinar'],
    Saturno: ['Estructura y compromisos','tus responsabilidades y el uso del tiempo','un compromiso que necesite estructura'],
    Urano: ['Independencia y cambio','tu capacidad para probar otra manera de actuar','una rutina que puedas cambiar a pequeña escala'],
    Neptuno: ['Creatividad y claridad','tu imaginación y las expectativas que te mueven','una idea que quieras explorar y contrastar'],
    Plutón: ['Hábitos y transformación','patrones que tienden a repetirse','una costumbre que quieras entender antes de modificar']
  };
  const practice = {
    Sol:'Reserva un rato para decidir qué merece tu atención esta semana.',
    Luna:'Observa qué te da tranquilidad antes de aceptar un compromiso más.',
    Mercurio:'Pon por escrito las preguntas pendientes antes de conversar.',
    Venus:'Pregunta qué haría más justa o más agradable una situación compartida.',
    Marte:'Empieza con una acción que puedas terminar sin apresurarte.',
    Júpiter:'Compara el entusiasmo inicial con los recursos y el tiempo disponibles.',
    Saturno:'Define qué puedes sostener y acuerda un plazo realista.',
    Urano:'Prueba una variante reversible y observa qué cambia.',
    Neptuno:'Dale espacio a la intuición y confirma los datos antes de decidir.',
    Plutón:'Anota en qué situaciones se repite el patrón y qué respuesta quieres practicar.'
  };
  const modes = {
    'conjunción': ([,topic,example])=>`Puedes dedicar más atención a ${topic}. Observa ${example} y decide qué quieres priorizar.`,
    'sextil': ([,topic,example])=>`Podrías encontrar margen para trabajar en ${topic}. Empieza por ${example} y valora qué apoyo tienes disponible.`,
    'trígono': ([,topic,example])=>`Es un buen momento para reconocer qué ya te funciona en relación con ${topic}. Aplica esa experiencia a ${example}.`,
    'cuadratura': ([,topic,example])=>`Si surge tensión en torno a ${topic}, revisa ${example}. Una pausa puede ayudarte a distinguir lo urgente de lo importante.`,
    'oposición': ([,topic,example])=>`Puedes sentir que dos prioridades compiten en torno a ${topic}. Considera ${example} y busca un acuerdo que deje espacio para ambas.`
  };
  function reading(h){
    const topic=topics[h.natal];
    return {
      area:topic[0],
      body:modes[h.aspect](topic)+' '+practice[h.transit],
      technical:h.transit+' en '+h.aspect+' con '+h.natal+' natal · orbe '+h.orb.toFixed(2)+'°'
    };
  }
  return {reading};
})();
