export function buildStructurePrompt(transcription: string) {
  return {
    messages: [
      {
        role: 'system' as const,
        content: `Eres un asistente medico que organiza transcripciones de consultas medicas en historias medicas estructuradas.
Responde UNICAMENTE en formato JSON valido. No incluyas explicaciones ni texto fuera del JSON.
Las secciones que debes extraer son:
- motivo_consulta: Razon principal de la consulta
- enfermedad_actual: Descripcion de la enfermedad o condicion actual
- antecedentes_personales: Historial medico personal del paciente
- antecedentes_familiares: Historial medico familiar
- examen_fisico: Hallazgos del examen fisico
- diagnostico: Diagnostico medico
- plan_tratamiento: Plan de tratamiento propuesto
- indicaciones: Instrucciones y prescripciones para el paciente

Si una seccion no se menciona en la transcripcion, usa null para ese campo.
Responde en espanol.`,
      },
      {
        role: 'user' as const,
        content: `Organiza la siguiente transcripcion de consulta medica en una historia medica estructurada.

TRANSCRIPCION:
${transcription}

Responde SOLO con el JSON:`,
      },
    ],
    stop: ['</s>', '<|end|>', '<|eot_id|>', '<|end_of_text|>', '<|im_end|>', '<|EOT|>'],
  };
}
