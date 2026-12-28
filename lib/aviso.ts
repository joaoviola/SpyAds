/** Um erro cujo texto pode ser mostrado à pessoa. O pormenor técnico fica só para o dono, no diagnóstico e no teste das ligações. */
export class Aviso extends Error { constructor(m: string, public status = 400, public tecnico = "") { super(m) } }
/** A Meta ainda não deixa esta conta usar a biblioteca: não é uma avaria, é um passo que falta ao dono. */
export const ESPERA_META = 428
