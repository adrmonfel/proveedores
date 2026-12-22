package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

/** Patrones para buscar con LIKE un texto tal cual, sin que ninguno de sus caracteres sea un comodín. */
final class PatronLike {

	/** La consulta que use el patrón tiene que llevarlo: `like :patron escape '!'`. */
	static final char ESCAPE = '!';

	private PatronLike() {
	}

	static String contiene(String texto) {
		StringBuilder patron = new StringBuilder("%");
		for (char caracter : texto.toCharArray()) {
			if (caracter == '%' || caracter == '_' || caracter == ESCAPE) {
				patron.append(ESCAPE);
			}
			patron.append(caracter);
		}
		return patron.append('%').toString();
	}

}
