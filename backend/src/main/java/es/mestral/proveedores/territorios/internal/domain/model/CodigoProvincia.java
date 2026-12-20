package es.mestral.proveedores.territorios.internal.domain.model;

import java.util.regex.Pattern;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoProvinciaException;

/** Código de una provincia en el INE: dos cifras. */
public record CodigoProvincia(String valor) {

	private static final Pattern FORMATO = Pattern.compile("[0-9]{2}");

	public CodigoProvincia {
		if (valor == null || !FORMATO.matcher(valor).matches()) {
			throw new InvalidCodigoProvinciaException();
		}
	}

}
