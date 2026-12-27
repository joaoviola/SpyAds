/** Um erro cujo texto pode ser mostrado ao dono. */
export class Aviso extends Error { constructor(m: string, public status = 400) { super(m) } }
